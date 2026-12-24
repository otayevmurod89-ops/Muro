import os,math,numpy as np,rasterio
from rasterio.warp import reproject,Resampling
from rasterio.transform import from_bounds
os.environ.update(CURL_CA_BUNDLE='/root/.ccr/ca-bundle.crt',GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_MULTIRANGE='YES')
from pyproj import Transformer
T=Transformer.from_crs(4326,32633,always_xy=True); cx,cy=T.transform(14.4260,40.8213); print(cx,cy)
R=7000; dem=np.full((1400,1400),np.nan,np.float32); tr=from_bounds(cx-R,cy-R,cx+R,cy+R,1400,1400)
z=13; n=2**z; xy=lambda lo,la:(int((lo+180)/360*n),int((1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n)); x0,y0=xy(14.335,40.89); x1,y1=xy(14.515,40.755); print(x0,x1,y0,y1)
for x in range(x0,x1+1):
    for y in range(y0,y1+1):
        with rasterio.open(f'/vsicurl/https://s3.amazonaws.com/elevation-tiles-prod/geotiff/{z}/{x}/{y}.tif') as s:
            t=np.full_like(dem,np.nan); reproject(s.read(1).astype(np.float32),t,src_transform=s.transform,src_crs=s.crs,dst_transform=tr,dst_crs='EPSG:32633',resampling=Resampling.cubic,src_nodata=s.nodata,dst_nodata=np.nan); dem=np.where(np.isnan(dem),t,dem)
print('dem',np.nanmin(dem),np.nanmax(dem),np.isnan(dem).sum())
np.save('ves/dem.npy',dem)
best=None
for d in ('S2A_33TVF_20230706_0','S2B_33TVF_20230711_0','S2A_33TVF_20230716_0','S2B_33TVF_20230721_0','S2A_33TVF_20230709_0','S2B_33TVF_20230714_0'):
    try:
        with rasterio.open(f'/vsicurl/https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/33/T/VF/2023/7/{d}_L2A/TCI.tif') as s:
            w=rasterio.windows.from_bounds(cx-R,cy-R,cx+R,cy+R,s.transform); a=s.read(window=w); m=a.mean(); c=(a.min(0)>200).mean(); print(d,a.shape,round(m,1),'cloud',round(c,4),'empty',(a.max(0)==0).mean())
            if (a.max(0)==0).mean()<.01 and (best is None or c<best[0]): best=(c,d,a)
    except Exception as e: print(d,e)
from PIL import Image
Image.fromarray(best[2].transpose(1,2,0)).save('ves/tci.png'); print(best[1],best[0])
