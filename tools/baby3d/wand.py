import numpy as np;from PIL import Image;from scipy.ndimage import gaussian_filter as G
a=np.load('out/pano.npy');print(np.percentile(a,[5,50,95]));a=np.stack([G(a[...,i],3.5,mode=('nearest','wrap')) for i in range(3)],-1);a=a[::-1]
a=a/np.percentile(a,99.5);Image.fromarray((np.sqrt(np.clip(a,0,1))*255).astype('u1')).save('web/wand.webp',quality=80)
