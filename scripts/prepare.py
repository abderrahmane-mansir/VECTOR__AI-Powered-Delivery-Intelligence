"""Build local map and directed delivery routes from the Morocco OSM extract."""
import osmium, networkx as nx, json, random, math
from collections import defaultdict
rng=random.Random(52)
roads=defaultdict(list)
buildings=[]
coasts=[]
parks=[]
G=nx.DiGraph()
def distance(a,b):
    return math.hypot((a[0]-b[0])*92800,(a[1]-b[1])*111000)
def save(name,data):
    with open('public/'+name,'w') as out:
        json.dump(data,out,separators=(',',':'))
major='motorway trunk primary'.split()
minor='secondary tertiary'.split()
local='unclassified residential living_street road'.split()
for w in osmium.FileProcessor('casa.osm.pbf').with_locations().with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)):
    if len(w.nodes)<2 or not w.nodes[0].location.valid(): continue
    x,y=w.nodes[0].lon,w.nodes[0].lat
    if not (-7.8<x<-7.38 and 33.43<y<33.74): continue
    h=w.tags.get('highway','').replace('_link','')
    path=[(round(n.lon,6),round(n.lat,6)) for n in w.nodes if n.location.valid()]
    if w.tags.get('natural')=='coastline':
        coasts.append(path)
    elif h in major+minor+local+['service','pedestrian','footway']:
        roads[3 if h in major else 2 if h in minor else 1 if h in local else 0].append(path)
        if h in major+minor+local and -7.69<x<-7.49 and 33.5<y<33.64 and w.tags.get('access') not in ('private','no'):
            one=w.tags.get('oneway','yes' if h=='motorway' or w.tags.get('junction')=='roundabout' else 'no')
            for a,b in zip(path,path[1:]):
                d=distance(a,b)*(1.35 if h in local else 1)
                if one!='-1': G.add_edge(a,b,weight=d)
                if one not in ('yes','1','true'): G.add_edge(b,a,weight=d)
    elif len(path)>3 and path[0]==path[-1]:
        if w.tags.get('leisure')=='park' or w.tags.get('landuse') in ('grass','forest'): parks.append([path])
        if 'building' in w.tags and -7.65<x<-7.53 and 33.535<y<33.61:
            buildings.append({'type':'Feature','properties':{'h':rng.randint(6,24)},'geometry':{'type':'Polygon','coordinates':[path]}})
print(len(G),len(buildings),len(coasts),flush=True)
def feature(kind,coords,level):
    return {'type':'Feature','properties':{'level':level},'geometry':{'type':kind,'coordinates':coords}}
features=[feature('MultiLineString',v,k) for k,v in roads.items()]
features.append(feature('MultiPolygon',parks,4))
while coasts:
    p=coasts.pop()
    while True:
        q=next((v for v in coasts if v[0]==p[-1] or v[-1]==p[0]),None)
        if not q: break
        coasts.remove(q)
        p=p+q[1:] if q[0]==p[-1] else q[:-1]+p
    if distance(p[0],p[-1])>10000:
        print(p[0],p[-1])
        p.extend([(p[-1][0],34),(p[0][0],34),p[0]])
        features.append(feature('Polygon',[p],5))
save('city.geojson',{'type':'FeatureCollection','features':features})
save('buildings.geojson',{'type':'FeatureCollection','features':buildings})
nodes=sorted(max(nx.strongly_connected_components(G),key=len))
def nearest(x,y): return min(nodes,key=lambda n:distance(n,(x,y)))
hubs=[nearest(-7.619,33.578),nearest(-7.563,33.594),nearest(-7.583,33.553)]
pool=[n for n in nodes if -7.628<n[0]<-7.551 and 33.55<n[1]<33.601 and G.degree(n)>=4]
routes=[]
for i in range(30):
    path=[hubs[i%3]]
    stops=[]
    for j in range(7 if i<20 else 6):
        dest=rng.choice([n for n in pool if 1050<distance(n,path[-1])<2850])
        pool.remove(dest)
        path.extend(nx.astar_path(G,path[-1],dest,heuristic=distance,weight='weight')[1:])
        stops.append(len(path)-1)
    routes.append(dict(path=path,stops=stops))
save('routes.json',routes)

