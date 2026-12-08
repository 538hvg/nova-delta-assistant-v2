// Local-only minimap player-arrow probe. It analyzes only the cropped canvas ImageData.
(function(root){
  'use strict';
  function detectPlayerArrow(imageData, options={}) {
    if (!imageData || !imageData.data || !Number.isFinite(imageData.width) || !Number.isFinite(imageData.height)) return null;
    const w=imageData.width,h=imageData.height,data=imageData.data;
    if(w<12||h<12||data.length<w*h*4)return null;
    const cx=(w-1)/2,cy=(h-1)/2,r=Math.max(5,Math.min(w,h)*(options.roiRadius??0.22));
    const minX=Math.max(0,Math.floor(cx-r)),maxX=Math.min(w-1,Math.ceil(cx+r));
    const minY=Math.max(0,Math.floor(cy-r)),maxY=Math.min(h-1,Math.ceil(cy+r));
    const mask=new Uint8Array(w*h);
    for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
      const dx=x-cx,dy=y-cy;if(dx*dx+dy*dy>r*r)continue;
      const i=(y*w+x)*4,red=data[i],green=data[i+1],blue=data[i+2],alpha=data[i+3];
      const max=Math.max(red,green,blue),min=Math.min(red,green,blue);
      const luminance=.2126*red+.7152*green+.0722*blue;
      const saturation=max===0?0:(max-min)/max;
      // Prefer bright, near-white HUD glyph pixels; ignore most bright map labels by
      // restricting the search to a compact center region around the player marker.
      if(alpha>160&&luminance>(options.threshold??205)&&saturation<.42)mask[y*w+x]=1;
    }
    const seen=new Uint8Array(w*h),components=[];
    for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
      const start=y*w+x;if(!mask[start]||seen[start])continue;
      const stack=[start],pts=[];seen[start]=1;
      while(stack.length){const id=stack.pop(),px=id%w,py=Math.floor(id/w);pts.push([px,py]);
        for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){if(!ox&&!oy)continue;const nx=px+ox,ny=py+oy;if(nx<minX||nx>maxX||ny<minY||ny>maxY)continue;const ni=ny*w+nx;if(mask[ni]&&!seen[ni]){seen[ni]=1;stack.push(ni)}}}
      if(pts.length>=5&&pts.length<=260)components.push(pts);
    }
    let best=null;
    for(const pts of components){
      const mx=pts.reduce((s,p)=>s+p[0],0)/pts.length,my=pts.reduce((s,p)=>s+p[1],0)/pts.length;
      let xx=0,yy=0,xy=0;for(const p of pts){const dx=p[0]-mx,dy=p[1]-my;xx+=dx*dx;yy+=dy*dy;xy+=dx*dy}
      xx/=pts.length;yy/=pts.length;xy/=pts.length;
      const trace=xx+yy,disc=Math.sqrt(Math.max(0,(xx-yy)*(xx-yy)+4*xy*xy));
      const major=(trace+disc)/2,minor=(trace-disc)/2,elongation=major/Math.max(.01,minor);
      if(elongation<1.35)continue;
      const angle=.5*Math.atan2(2*xy,xx-yy),ux=Math.cos(angle),uy=Math.sin(angle);
      let third=0,low=Infinity,high=-Infinity;
      for(const p of pts){const projection=(p[0]-mx)*ux+(p[1]-my)*uy;third+=projection*projection*projection;low=Math.min(low,projection);high=Math.max(high,projection)}
      third/=pts.length;const skew=third/Math.pow(Math.max(.01,major),1.5);
      // Triangle tips have a longer, lower-density tail. The sign of skew selects
      // the forward end of the PCA axis; ambiguous shapes are rejected.
      if(Math.abs(skew)<.12)continue;
      const sign=skew>0?1:-1;
      let heading=(Math.atan2(uy*sign,ux*sign)*180/Math.PI+360)%360;
      const centerDistance=Math.hypot(mx-cx,my-cy)/Math.max(1,r);
      const confidence=Math.max(0,Math.min(.94,.35+Math.min(.35,(elongation-1.3)*.18)+Math.min(.18,Math.abs(skew)*.22)+(1-centerDistance)*.12));
      const score=confidence+Math.min(.08,pts.length/1000);
      if(!best||score>best.score)best={score,detected:confidence>=.55,x:mx/w,y:my/h,heading,confidence,area:pts.length,elongation,skew};
    }
    return best?{detected:best.detected,x:best.x,y:best.y,heading:best.heading,confidence:best.confidence,area:best.area}:null;
  }
  // Least-squares affine registration from minimap pixel coordinates to full-map
  // normalized coordinates. At least three non-collinear landmark correspondences
  // are required; callers must reject high residuals and stale calibrations.
  function fitAffineTransform(pairs) {
    if(!Array.isArray(pairs)||pairs.length<3)return null;
    const clean=pairs.filter(p=>p&&Number.isFinite(p.sx)&&Number.isFinite(p.sy)&&Number.isFinite(p.tx)&&Number.isFinite(p.ty));
    if(clean.length<3)return null;
    const solve=(values)=>{
      const m=[[0,0,0,0],[0,0,0,0],[0,0,0,0]];
      for(const p of clean){const v=[p.sx,p.sy,1],t=values(p);for(let i=0;i<3;i++){for(let j=0;j<3;j++)m[i][j]+=v[i]*v[j];m[i][3]+=v[i]*t}}
      for(let c=0;c<3;c++){let pivot=c;for(let r=c+1;r<3;r++)if(Math.abs(m[r][c])>Math.abs(m[pivot][c]))pivot=r;
        if(Math.abs(m[pivot][c])<1e-10)return null;
        [m[c],m[pivot]]=[m[pivot],m[c]];const d=m[c][c];for(let j=c;j<4;j++)m[c][j]/=d;
        for(let r=0;r<3;r++){if(r===c)continue;const f=m[r][c];for(let j=c;j<4;j++)m[r][j]-=f*m[c][j]}}
      return [m[0][3],m[1][3],m[2][3]];
    };
    const ax=solve(p=>p.tx),ay=solve(p=>p.ty);if(!ax||!ay)return null;
    let sum=0;for(const p of clean){const x=ax[0]*p.sx+ax[1]*p.sy+ax[2],y=ay[0]*p.sx+ay[1]*p.sy+ay[2];sum+=(x-p.tx)**2+(y-p.ty)**2}
    const rms=Math.sqrt(sum/clean.length);
    return {a:ax[0],b:ax[1],c:ax[2],d:ay[0],e:ay[1],f:ay[2],rms,pairs:clean.length};
  }
  function applyAffineTransform(transform, point) {
    if(!transform||!point||![transform.a,transform.b,transform.c,transform.d,transform.e,transform.f,point.x,point.y].every(Number.isFinite))return null;
    const x=transform.a*point.x+transform.b*point.y+transform.c;
    const y=transform.d*point.x+transform.e*point.y+transform.f;
    if(!Number.isFinite(x)||!Number.isFinite(y))return null;
    return {x,y};
  }
  root.NovaMinimapVision={detectPlayerArrow,fitAffineTransform,applyAffineTransform};
})(typeof window!=='undefined'?window:globalThis);
