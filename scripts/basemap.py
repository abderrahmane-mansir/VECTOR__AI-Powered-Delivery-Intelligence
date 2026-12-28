"""Reproject Sentinel-2 true colour and rasterize OSM for the two local map sources."""
import sys, json
import rasterio as rio
from rasterio.transform import from_bounds
from rasterio.warp import transform_bounds, reproject, Resampling, transform_geom
from rasterio.features import rasterize
from rasterio.windows import from_bounds as window
import numpy as np

bounds = (-7.8,33.43,-7.38,33.74)
target = 'EPSG:3857'
w,h=3968,3520
extent=transform_bounds('EPSG:4326',target,*bounds)
transform=from_bounds(*extent,w,h)
def save(name,data):
    with rio.open('public/'+name+'.jpg','w',driver='JPEG',height=h,width=w,count=3,dtype='uint8',quality=90) as dst:
        dst.write(data)

with rio.open(sys.argv[1]) as source:
    rgb=np.zeros((3,h,w),dtype='uint8')
    area=window(*transform_bounds('EPSG:4326',source.crs,*bounds),transform=source.transform).round_offsets().round_lengths()
    for i in range(3):
        reproject(source.read(i+1,window=area),rgb[i],src_crs=source.crs,src_transform=source.window_transform(area),dst_transform=transform,dst_crs=target,resampling=Resampling.bilinear)
    save('casablanca',rgb)

features=json.load(open('public/city.geojson'))['features']
palette=np.array([[27,29,28],[39,41,40],[50,53,51],[77,78,76],[107,106,100],[29,47,38],[12,27,36]],dtype='uint8')
shapes=[(transform_geom('EPSG:4326',target,f['geometry']),f['properties']['level']+1) for f in sorted(features,key=lambda f:(f['properties']['level']+2)%6)]
codes=rasterize(shapes,out_shape=(h,w),transform=transform,dtype='uint8')
save('streets',palette[codes].transpose(2,0,1))

