// Local-only minimap player-arrow probe. It analyzes only the cropped canvas ImageData.
(function(root){
  'use strict';
  // Detect Delta Force's green numbered player marker. Unlike the older white-arrow
  // probe, this recognizes the filled green player badge and a nearby detached pointer.
  // Coordinates are the badge center; heading is only emitted when a plausible pointer
  // component is found nearby, so the detector never invents a compass direction.
  function detectGreenPlayerMarker(imageData, options={}) {
    if(!imageData||!imageData.data||!Number.isFinite(imageData.width)||!Number.isFinite(imageData.height))return null;
    const w=imageData.width,h=imageData.height,data=imageData.data,minDim=Math.min(w,h);
    if(w<24||h<24||data.length<w*h*4)return null;
    const cx=(w-1)/2,cy=(h-1)/2,roi=minDim*(options.roiRadius??.20);
    const minX=Math.max(0,Math.floor(cx-roi)),maxX=Math.min(w-1,Math.ceil(cx+roi));
    const minY=Math.max(0,Math.floor(cy-roi)),maxY=Math.min(h-1,Math.ceil(cy+roi));
    const mask=new Uint8Array(w*h);
    for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
      if(Math.hypot(x-cx,y-cy)>roi)continue;
      const i=(y*w+x)*4,r=data[i],g=data[i+1],b=data[i+2],a=data[i+3];
      if(a>150&&g>=(options.minGreen??115)&&g-r>=(options.greenRedGap??32)&&g-b>=(options.greenBlueGap??8)&&g>r*1.16&&g>b*1.03)mask[y*w+x]=1;
    }
    const seen=new Uint8Array(w*h),components=[];
    for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
      const start=y*w+x;if(!mask[start]||seen[start])continue;
      const stack=[start],pts=[];seen[start]=1;
      while(stack.length){const id=stack.pop(),px=id%w,py=Math.floor(id/w);pts.push([px,py]);
        for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){if(!ox&&!oy)continue;const nx=px+ox,ny=py+oy;if(nx<minX||nx>maxX||ny<minY||ny>maxY)continue;const ni=ny*w+nx;if(mask[ni]&&!seen[ni]){seen[ni]=1;stack.push(ni)}}}
      if(pts.length>=8&&pts.length<=Math.max(4000,w*h*.08)){
        let left=w,top=h,right=0,bottom=0,sx=0,sy=0;
        for(const p of pts){left=Math.min(left,p[0]);right=Math.max(right,p[0]);top=Math.min(top,p[1]);bottom=Math.max(bottom,p[1]);sx+=p[0];sy+=p[1]}
        components.push({pts,area:pts.length,left,top,right,bottom,bw:right-left+1,bh:bottom-top+1,x:sx/pts.length,y:sy/pts.length});
      }
    }
    const minBadge=minDim*(options.minBadgeSize??.035),maxBadge=minDim*(options.maxBadgeSize??.22);
    const badges=components.filter(c=>c.bw>=minBadge&&c.bh>=minBadge&&c.bw<=maxBadge&&c.bh<=maxBadge&&
      c.bw/c.bh>=.58&&c.bw/c.bh<=1.55&&c.area/(c.bw*c.bh)>=.24&&Math.hypot(c.x-cx,c.y-cy)<=roi*.78);
    if(!badges.length)return null;
    // Prefer the compact, near-center badge over a larger green loot/HUD symbol.
    // Area alone is a poor discriminator: nearby map icons can be much larger.
    const badgeScore=c=>{
      const center=Math.hypot(c.x-cx,c.y-cy)/Math.max(1,roi*.78);
      const aspect=Math.min(c.bw,c.bh)/Math.max(c.bw,c.bh);
      const fill=c.area/Math.max(1,c.bw*c.bh);
      const size=Math.sqrt(c.bw*c.bh)/Math.max(1,minDim);
      const sizePrior=Math.exp(-Math.abs(Math.log(Math.max(.001,size)/.10))*1.4);
      return (1-Math.min(1,center))*.48+aspect*.22+Math.min(1,fill/.72)*.16+sizePrior*.14;
    };
    badges.sort((a,b)=>badgeScore(b)-badgeScore(a));
    // Fail closed when two similarly plausible green badges are equally close to
    // the minimap center. Picking the first scan-order candidate would create a
    // confident but arbitrary player jump when HUD/map icons overlap the ROI.
    if(badges.length>1){
      const first=badges[0],second=badges[1];
      const firstScore=badgeScore(first),secondScore=badgeScore(second);
      const firstCenter=Math.hypot(first.x-cx,first.y-cy)/Math.max(1,roi);
      const secondCenter=Math.hypot(second.x-cx,second.y-cy)/Math.max(1,roi);
      const ambiguityMargin=Number.isFinite(options.ambiguityMargin)?Math.max(0,options.ambiguityMargin):.015;
      const centerTie=Number.isFinite(options.centerTie)?Math.max(0,options.centerTie):.04;
      if(Math.abs(firstScore-secondScore)<=ambiguityMargin&&Math.abs(firstCenter-secondCenter)<=centerTie)return null;
    }
    const badge=badges[0];
    // A small pointer can touch the numbered disc and become one connected component.
    // The coordinate medians remain close to the circular core even when a narrow
    // pointer extends from it; use the radial excess to recover that pointer direction.
    const median=values=>{values.sort((a,b)=>a-b);return values[Math.floor(values.length/2)]};
    const coreX=median(badge.pts.map(p=>p[0])),coreY=median(badge.pts.map(p=>p[1]));
    const radii=badge.pts.map(p=>Math.hypot(p[0]-coreX,p[1]-coreY)).sort((a,b)=>a-b);
    const coreRadius=Math.max(2,radii[Math.floor(radii.length*.90)]||Math.min(badge.bw,badge.bh)*.38);
    const excess=badge.pts.filter(p=>{const d=Math.hypot(p[0]-coreX,p[1]-coreY);return d>coreRadius*1.10&&d<coreRadius*1.85});
    let pointerX=0,pointerY=0,pointerArea=0;
    if(excess.length>=3){pointerX=excess.reduce((s,p)=>s+p[0]-coreX,0)/excess.length;pointerY=excess.reduce((s,p)=>s+p[1]-coreY,0)/excess.length;pointerArea=excess.length}
    // Also support a detached pointer glyph, but only when no attached radial extension
    // was found. Nearby isolated map symbols are deliberately not treated as heading.
    if(pointerArea<3){
      const nearby=components.filter(c=>c!==badge&&c.area>=Math.max(8,badge.area*.025)&&c.area<=badge.area*.38&&
        Math.hypot(c.x-coreX,c.y-coreY)>=minDim*.025&&Math.hypot(c.x-coreX,c.y-coreY)<=minDim*.13&&
        Math.max(c.bw,c.bh)<=minDim*.10&&Math.max(c.bw,c.bh)/Math.max(1,Math.min(c.bw,c.bh))>=1.08&&c.area/(c.bw*c.bh)>=.30).sort((a,b)=>a.area-b.area);
      const pointer=nearby[0];
      if(pointer){pointerX=pointer.x-coreX;pointerY=pointer.y-coreY;pointerArea=pointer.area}
    }
    const heading=pointerArea>=3?(Math.atan2(pointerX,-pointerY)*180/Math.PI+360)%360:null;
    const centerOffset=Math.hypot(coreX-cx,coreY-cy)/Math.max(1,roi);
    const confidence=Math.max(.55,Math.min(.94,.72+(1-centerOffset)*.12+Math.min(.10,badge.area/(minDim*minDim)*8)));
    return {detected:true,kind:'green-player-marker',x:coreX/w,y:coreY/h,heading,headingConfidence:pointerArea>=3?Math.min(.86,.50+pointerArea/Math.max(1,badge.area)*2):0,confidence,area:badge.area,pointerArea};
  }

  function fitPreviewDimensions(sourceWidth,sourceHeight,maxWidth=320,maxHeight=240) {
    if(![sourceWidth,sourceHeight,maxWidth,maxHeight].every(Number.isFinite)||sourceWidth<=0||sourceHeight<=0||maxWidth<=0||maxHeight<=0)return null;
    const scale=Math.min(1,maxWidth/sourceWidth,maxHeight/sourceHeight);
    return {width:Math.max(1,Math.round(sourceWidth*scale)),height:Math.max(1,Math.round(sourceHeight*scale))};
  }
  function isReliableHeading(probe,minConfidence=.55) {
    if(!probe||!Number.isFinite(probe.heading)||!Number.isFinite(minConfidence)||minConfidence<0||minConfidence>1)return false;
    const confidence=Number.isFinite(probe.headingConfidence)?probe.headingConfidence:probe.confidence;
    return Number.isFinite(confidence)&&confidence>=minConfidence;
  }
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
      if(pts.length>=24&&pts.length<=260)components.push(pts);
    }
    let best=null;
    for(const pts of components){
      let left=w,top=h,right=0,bottom=0;
      for(const p of pts){left=Math.min(left,p[0]);right=Math.max(right,p[0]);top=Math.min(top,p[1]);bottom=Math.max(bottom,p[1])}
      const boxW=right-left+1,boxH=bottom-top+1,boxArea=boxW*boxH;
      const fill=pts.length/boxArea,shortSide=Math.min(boxW,boxH),longSide=Math.max(boxW,boxH);
      // Reject thin lines, sparse sparkles, oversized text strokes and broad HUD
      // clutter before running the more expensive orientation/skew analysis.
      if(shortSide<3||longSide>Math.max(18,r*1.05)||fill<.22||fill>.92)continue;
      const mx=pts.reduce((s,p)=>s+p[0],0)/pts.length,my=pts.reduce((s,p)=>s+p[1],0)/pts.length;
      const centerDistance=Math.hypot(mx-cx,my-cy)/Math.max(1,r);
      if(centerDistance>.62)continue;
      let xx=0,yy=0,xy=0;for(const p of pts){const dx=p[0]-mx,dy=p[1]-my;xx+=dx*dx;yy+=dy*dy;xy+=dx*dy}
      xx/=pts.length;yy/=pts.length;xy/=pts.length;
      const trace=xx+yy,disc=Math.sqrt(Math.max(0,(xx-yy)*(xx-yy)+4*xy*xy));
      const major=(trace+disc)/2,minor=(trace-disc)/2,elongation=major/Math.max(.01,minor);
      if(elongation<1.35)continue;
      const angle=.5*Math.atan2(2*xy,xx-yy),ux=Math.cos(angle),uy=Math.sin(angle);
      let low=Infinity,high=-Infinity;
      for(const p of pts){const projection=(p[0]-mx)*ux+(p[1]-my)*uy;low=Math.min(low,projection);high=Math.max(high,projection)}
      // PCA axis direction is arbitrary, so skew sign alone is not a stable compass.
      // A triangular arrow tip is the narrow end; compare perpendicular spread at
      // both ends and point toward the end with less cross-axis width.
      let lowSpread=0,highSpread=0,lowCount=0,highCount=0;
      const span=Math.max(.01,high-low),perpX=-uy,perpY=ux;
      for(const p of pts){
        const dx=p[0]-mx,dy=p[1]-my,projection=dx*ux+dy*uy,perp=Math.abs(dx*perpX+dy*perpY);
        if(projection<=low+span*.30){lowSpread+=perp;lowCount++}
        if(projection>=high-span*.30){highSpread+=perp;highCount++}
      }
      if(!lowCount||!highCount)continue;
      lowSpread/=lowCount;highSpread/=highCount;
      const taper=Math.abs(lowSpread-highSpread)/Math.max(.5,lowSpread,highSpread);
      if(taper<.16)continue;
      const sign=lowSpread<highSpread?-1:1;
      // Screen-space vector (0°=right, 90°=down) -> radar heading (0°=up, 90°=right).
      const heading=(Math.atan2(uy*sign,ux*sign)*180/Math.PI+90+360)%360;
      const shapeQuality=Math.min(1,fill/.48)*Math.min(1,longSide/8);
      const confidence=Math.max(0,Math.min(.94,.30+Math.min(.32,(elongation-1.3)*.17)+Math.min(.18,taper*.22)+(1-centerDistance)*.10+shapeQuality*.08));
      const score=confidence+Math.min(.08,pts.length/1000);
      if(!best||score>best.score)best={score,detected:confidence>=.55,x:mx/w,y:my/h,heading,confidence,area:pts.length,elongation,taper};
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
    // A mathematically small residual is not enough: nearly parallel output axes
    // collapse map area and make both position and compass-heading transforms unstable.
    const colX=Math.hypot(ax[0],ay[0]),colY=Math.hypot(ax[1],ay[1]);
    const determinant=ax[0]*ay[1]-ax[1]*ay[0];
    if(!Number.isFinite(determinant)||colX<1e-10||colY<1e-10||Math.abs(determinant)<=colX*colY*1e-4)return null;
    return {a:ax[0],b:ax[1],c:ax[2],d:ay[0],e:ay[1],f:ay[2],rms,pairs:clean.length};
  }
  // Transform a compass heading (0°=up, 90°=right) through a pixel-to-map affine transform.
  // Screen/map coordinates use +x right and +y down, so the compass vector is (sin θ, -cos θ).
  function transformHeading(transform, heading) {
    if(!transform||!Number.isFinite(heading)||![transform.a,transform.b,transform.d,transform.e].every(Number.isFinite))return null;
    const angle=((heading%360)+360)%360*Math.PI/180;
    const vx=Math.sin(angle),vy=-Math.cos(angle);
    const x=transform.a*vx+transform.b*vy,y=transform.d*vx+transform.e*vy;
    if(!Number.isFinite(x)||!Number.isFinite(y)||Math.hypot(x,y)<1e-9)return null;
    return (Math.atan2(x,-y)*180/Math.PI+360)%360;
  }
  function applyAffineTransform(transform, point) {
    if(!transform||!point||![transform.a,transform.b,transform.c,transform.d,transform.e,transform.f,point.x,point.y].every(Number.isFinite))return null;
    const x=transform.a*point.x+transform.b*point.y+transform.c;
    const y=transform.d*point.x+transform.e*point.y+transform.f;
    if(!Number.isFinite(x)||!Number.isFinite(y))return null;
    return {x,y};
  }

  // Estimate frame-to-frame minimap background translation using robust patch
  // matching. The returned dx/dy describe where static background features moved
  // in the new frame; this is not a full-map registration by itself.
  function trackMinimapMotion(previous,current,options={}) {
    if(!previous||!current||previous.width!==current.width||previous.height!==current.height)return null;
    const w=previous.width,h=previous.height,a=previous.data,b=current.data;
    if(!Number.isInteger(w)||!Number.isInteger(h)||w<32||h<32||!a||!b||a.length<w*h*4||b.length<w*h*4)return null;
    const radius=Math.max(2,Math.min(32,Math.floor(options.searchRadius??12)));
    const patch=Math.max(1,Math.min(5,Math.floor(options.patchRadius??2)));
    const stride=Math.max(4,Math.min(24,Math.floor(options.stride??10)));
    const scanStride=Math.max(stride,Math.ceil(Math.sqrt((w*h)/Math.max(16,Math.min(256,Math.floor(options.maxCandidates??96))))));
    const maxError=Number.isFinite(options.maxMeanError)?options.maxMeanError:34;
    const minTexture=Number.isFinite(options.minTexture)?options.minTexture:180;
    const grayA=new Uint8Array(w*h),grayB=new Uint8Array(w*h);
    for(let p=0,i=0;p<w*h;p++,i+=4){grayA[p]=Math.round(.299*a[i]+.587*a[i+1]+.114*a[i+2]);grayB[p]=Math.round(.299*b[i]+.587*b[i+1]+.114*b[i+2])}
    const matches=[];
    for(let y=patch+radius+1;y<h-patch-radius-1;y+=stride)for(let x=patch+radius+1;x<w-patch-radius-1;x+=scanStride){
      // Exclude the player-centred HUD glyph; prefer textured static background.
      if(Math.hypot(x-(w-1)/2,y-(h-1)/2)<Math.min(w,h)*.16)continue;
      let mean=0,n=0;for(let py=-patch;py<=patch;py++)for(let px=-patch;px<=patch;px++){mean+=grayA[(y+py)*w+x+px];n++}mean/=n;
      let variance=0;for(let py=-patch;py<=patch;py++)for(let px=-patch;px<=patch;px++){const d=grayA[(y+py)*w+x+px]-mean;variance+=d*d}
      if(variance/n<minTexture)continue;
      let best=Infinity,second=Infinity,bx=0,by=0;
      for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
        let error=0;for(let py=-patch;py<=patch;py++)for(let px=-patch;px<=patch;px++)error+=Math.abs(grayA[(y+py)*w+x+px]-grayB[(y+dy+py)*w+x+dx+px]);
        error/=n;if(error<best){second=best;best=error;bx=dx;by=dy}else if(error<second)second=error;
      }
      if(best<=maxError&&second>best*1.08)matches.push({dx:bx,dy:by,error:best});
    }
    if(matches.length<4)return null;
    const median=values=>{const s=values.slice().sort((x,y)=>x-y);return s[Math.floor(s.length/2)]};
    const dx=median(matches.map(m=>m.dx)),dy=median(matches.map(m=>m.dy));
    const inliers=matches.filter(m=>Math.hypot(m.dx-dx,m.dy-dy)<=2.5);
    if(inliers.length<4)return null;
    const meanError=inliers.reduce((s,m)=>s+m.error,0)/inliers.length;
    return {dx,dy,matches:matches.length,inliers:inliers.length,meanError,confidence:Math.min(.98,(inliers.length/matches.length)*Math.max(0,1-meanError/Math.max(1,maxError)))};
  }

  // Require tracked patches to span a meaningful 2D area. A cluster of nearly
  // identical local matches can fit a transform numerically but cannot constrain
  // rotation/scale reliably, so reject narrow or nearly collinear support.
  function hasSpatialCoverage(points,width,height,options={}) {
    if(!Array.isArray(points)||!Number.isFinite(width)||!Number.isFinite(height)||width<1||height<1)return false;
    const ps=points.filter(p=>p&&Number.isFinite(p.sx)&&Number.isFinite(p.sy));
    if(ps.length<4)return false;
    const minSpan=Number.isFinite(options.minSpanFraction)?Math.max(.05,options.minSpanFraction):.20;
    let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity,mx=0,my=0;
    for(const p of ps){minX=Math.min(minX,p.sx);maxX=Math.max(maxX,p.sx);minY=Math.min(minY,p.sy);maxY=Math.max(maxY,p.sy);mx+=p.sx;my+=p.sy}
    if(maxX-minX<width*minSpan||maxY-minY<height*minSpan)return false;
    mx/=ps.length;my/=ps.length;
    let xx=0,yy=0,xy=0;
    for(const p of ps){const x=p.sx-mx,y=p.sy-my;xx+=x*x;yy+=y*y;xy+=x*y}
    xx/=ps.length;yy/=ps.length;xy/=ps.length;
    const trace=xx+yy,disc=Math.sqrt(Math.max(0,(xx-yy)*(xx-yy)+4*xy*xy));
    const major=(trace+disc)/2,minor=(trace-disc)/2;
    const minRatio=Number.isFinite(options.minEigenRatio)?Math.max(0,options.minEigenRatio):.035;
    return major>1e-6&&minor/major>=minRatio;
  }

  // Calibration anchors must cover the minimap and world map, not just form a
  // numerically solvable triangle in one small corner. Coordinates are pixels on
  // the source minimap and normalized 0..1 coordinates on the destination map.
  function hasCalibrationCoverage(pairs,width,height,options={}) {
    if(!Array.isArray(pairs)||!Number.isFinite(width)||!Number.isFinite(height)||width<1||height<1)return false;
    const ps=pairs.filter(p=>p&&[p.sx,p.sy,p.tx,p.ty].every(Number.isFinite));
    if(ps.length<3)return false;
    // Source anchors must lie inside the captured minimap; destination anchors
    // must be normalized coordinates on the active full-map image. Out-of-frame
    // clicks are not calibration evidence, even if an affine fit has low RMS.
    if(ps.some(p=>p.sx<0||p.sx>width||p.sy<0||p.sy>height||p.tx<0||p.tx>1||p.ty<0||p.ty>1))return false;
    const bounds=(key)=>{let lo=Infinity,hi=-Infinity;for(const p of ps){lo=Math.min(lo,p[key]);hi=Math.max(hi,p[key])}return hi-lo};
    const sourceMin=Number.isFinite(options.sourceMinSpan)?options.sourceMinSpan:.24;
    const targetMin=Number.isFinite(options.targetMinSpan)?options.targetMinSpan:.035;
    if(bounds('sx')<width*sourceMin||bounds('sy')<height*sourceMin||bounds('tx')<targetMin||bounds('ty')<targetMin)return false;
    const maxTriangleArea=(xKey,yKey,scale)=>{
      let area=0;
      for(let i=0;i<ps.length-2;i++)for(let j=i+1;j<ps.length-1;j++)for(let k=j+1;k<ps.length;k++){
        const a=ps[i],b=ps[j],c=ps[k];
        const cross=Math.abs((b[xKey]-a[xKey])*(c[yKey]-a[yKey])-(b[yKey]-a[yKey])*(c[xKey]-a[xKey]))*.5/scale;
        area=Math.max(area,cross);
      }
      return area;
    };
    const sourceArea=maxTriangleArea('sx','sy',width*height);
    const targetArea=maxTriangleArea('tx','ty',1);
    return sourceArea>=(options.minSourceTriangleArea??.025)&&targetArea>=(options.minTargetTriangleArea??.0015);
  }

  // Track multiple textured background patches and fit a robust similarity
  // transform. Coordinates describe static scenery from previous -> current frame.
  function trackMinimapSimilarity(previous,current,options={}) {
    if(!previous||!current||previous.width!==current.width||previous.height!==current.height)return null;
    const w=previous.width,h=previous.height,a=previous.data,b=current.data;
    if(!Number.isInteger(w)||!Number.isInteger(h)||w<48||h<48||!a||!b||a.length<w*h*4||b.length<w*h*4)return null;
    const radius=Math.max(3,Math.min(24,Math.floor(options.searchRadius??10)));
    const patch=Math.max(1,Math.min(4,Math.floor(options.patchRadius??2)));
    const stride=Math.max(6,Math.min(28,Math.floor(options.stride??12)));
    const scanStride=Math.max(stride,Math.ceil(Math.sqrt((w*h)/Math.max(16,Math.min(256,Math.floor(options.maxCandidates??96))))));
    const maxError=Number.isFinite(options.maxPatchError)?options.maxPatchError:24;
    const minTexture=Number.isFinite(options.minTexture)?options.minTexture:180;
    const minMatches=Math.max(4,Math.min(20,Math.floor(options.minMatches??5)));
    const grayA=new Uint8Array(w*h),grayB=new Uint8Array(w*h);
    for(let p=0,i=0;p<w*h;p++,i+=4){grayA[p]=Math.round(.299*a[i]+.587*a[i+1]+.114*a[i+2]);grayB[p]=Math.round(.299*b[i]+.587*b[i+1]+.114*b[i+2])}
    const matches=[];
    for(let y=patch+radius+1;y<h-patch-radius-1;y+=stride)for(let x=patch+radius+1;x<w-patch-radius-1;x+=scanStride){
      if(Math.hypot(x-(w-1)/2,y-(h-1)/2)<Math.min(w,h)*.17)continue;
      let mean=0,n=0;for(let py=-patch;py<=patch;py++)for(let px=-patch;px<=patch;px++){mean+=grayA[(y+py)*w+x+px];n++}mean/=n;
      let variance=0;for(let py=-patch;py<=patch;py++)for(let px=-patch;px<=patch;px++){const d=grayA[(y+py)*w+x+px]-mean;variance+=d*d}
      if(variance/n<minTexture)continue;
      let best=Infinity,second=Infinity,bx=0,by=0;
      for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
        let error=0;for(let py=-patch;py<=patch;py++)for(let px=-patch;px<=patch;px++)error+=Math.abs(grayA[(y+py)*w+x+px]-grayB[(y+dy+py)*w+x+dx+px]);
        error/=n;if(error<best){second=best;best=error;bx=dx;by=dy}else if(error<second)second=error;
      }
      if(best<=maxError&&second-best>.65&&second>best*1.06)matches.push({sx:x,sy:y,tx:x+bx,ty:y+by,error:best});
    }
    if(matches.length<minMatches)return null;
    const fit=estimateSimilarityRansac(matches,{threshold:options.ransacThreshold??2.5});
    if(!fit||fit.inliers<minMatches)return null;
    const inlierSet=matches.filter(p=>Math.hypot(fit.a*p.sx-fit.b*p.sy+fit.dx-p.tx,fit.b*p.sx+fit.a*p.sy+fit.dy-p.ty)<= (options.ransacThreshold??2.5));
    if(!hasSpatialCoverage(inlierSet,w,h,options.spatialCoverage||{}))return null;
    const meanError=inlierSet.reduce((s,p)=>s+p.error,0)/inlierSet.length;
    const confidence=Math.max(0,Math.min(.98,fit.inlierRatio*Math.max(0,1-meanError/Math.max(1,maxError))*Math.min(1,fit.inliers/8)));
    if(!Number.isFinite(confidence)||confidence<(options.minConfidence??.38))return null;
    return {dx:fit.dx,dy:fit.dy,scale:fit.scale,rotation:fit.rotation,matches:matches.length,inliers:fit.inliers,
      meanError,rms:fit.rms,confidence,inlierRatio:fit.inlierRatio};
  }

  // Rebase a calibrated minimap->world affine transform when the background
  // translates, rotates, or scales. motion maps old frame coordinates p to
  // new frame coordinates q = s*R*p + [dx,dy].
  function rebaseAffineTransform(transform,motion,options={}) {
    if(!transform||!motion||![transform.a,transform.b,transform.c,transform.d,transform.e,transform.f,motion.dx,motion.dy].every(Number.isFinite))return null;
    const minConfidence=Number.isFinite(options.minConfidence)?options.minConfidence:.35;
    const maxMotion=Number.isFinite(options.maxMotion)?options.maxMotion:24;
    const scale=Number.isFinite(motion.scale)?motion.scale:1;
    const rotation=Number.isFinite(motion.rotation)?motion.rotation:0;
    const maxRotation=Number.isFinite(options.maxRotation)?options.maxRotation:.45;
    if(!Number.isFinite(motion.confidence)||motion.confidence<minConfidence||
      Math.abs(motion.dx)>maxMotion||Math.abs(motion.dy)>maxMotion||
      scale<.7||scale>1.4||Math.abs(rotation)>maxRotation)return null;
    const cs=Math.cos(rotation)/scale,sn=Math.sin(rotation)/scale;
    // Inverse of the old->new similarity transform, excluding translation.
    const ia=cs,ib=sn,id=-sn,ie=cs;
    const a=transform.a*ia+transform.b*id,b=transform.a*ib+transform.b*ie;
    const d=transform.d*ia+transform.e*id,e=transform.d*ib+transform.e*ie;
    return {...transform,a,b,d,e,
      c:transform.c-a*motion.dx-b*motion.dy,
      f:transform.f-d*motion.dx-e*motion.dy,
      motionScale:scale,motionRotation:rotation};
  }


  // Least-squares 2D similarity fit for frame-to-frame landmark tracks.
  // Each pair maps (sx,sy) in the previous frame to (tx,ty) in the current.
  function fitSimilarityTransform(pairs,options={}) {
    if(!Array.isArray(pairs))return null;
    const ps=pairs.filter(p=>p&&[p.sx,p.sy,p.tx,p.ty].every(Number.isFinite));
    if(ps.length<2)return null;
    // Two nearly coincident tracks can produce an arbitrary rotation/scale from
    // a fraction of a pixel of noise. Require a real source-space baseline.
    const minBaseline=Number.isFinite(options.minBaselineDistance)?Math.max(0,options.minBaselineDistance):4;
    let maxBaseline2=0;
    for(let i=0;i<ps.length-1;i++)for(let j=i+1;j<ps.length;j++){
      const dx=ps[i].sx-ps[j].sx,dy=ps[i].sy-ps[j].sy;
      maxBaseline2=Math.max(maxBaseline2,dx*dx+dy*dy);
    }
    if(maxBaseline2<minBaseline*minBaseline)return null;
    const sx=ps.reduce((s,p)=>s+p.sx,0)/ps.length,sy=ps.reduce((s,p)=>s+p.sy,0)/ps.length;
    const tx=ps.reduce((s,p)=>s+p.tx,0)/ps.length,ty=ps.reduce((s,p)=>s+p.ty,0)/ps.length;
    let den=0,ar=0,ai=0;
    for(const p of ps){const x=p.sx-sx,y=p.sy-sy,u=p.tx-tx,v=p.ty-ty;den+=x*x+y*y;ar+=x*u+y*v;ai+=x*v-y*u}
    if(den<1e-8)return null;
    const a=ar/den,b=ai/den,dx=tx-a*sx+b*sy,dy=ty-b*sx-a*sy,scale=Math.hypot(a,b),rotation=Math.atan2(b,a);
    if(![a,b,dx,dy,scale,rotation].every(Number.isFinite)||scale<.05||scale>20)return null;
    let sum=0;for(const p of ps){const x=a*p.sx-b*p.sy+dx,y=b*p.sx+a*p.sy+dy;sum+=(x-p.tx)**2+(y-p.ty)**2}
    return {a,b,dx,dy,scale,rotation,rms:Math.sqrt(sum/ps.length),pairs:ps.length};
  }
  function estimateSimilarityRansac(pairs,options={}) {
    if(!Array.isArray(pairs))return null;
    const ps=pairs.filter(p=>p&&[p.sx,p.sy,p.tx,p.ty].every(Number.isFinite));
    if(ps.length<2)return null;
    const threshold=Number.isFinite(options.threshold)?Math.max(.1,options.threshold):2.5;
    const fitOptions={minBaselineDistance:options.minBaselineDistance};
    let best=null;
    for(let i=0;i<ps.length-1;i++)for(let j=i+1;j<ps.length;j++){
      const model=fitSimilarityTransform([ps[i],ps[j]],fitOptions);if(!model)continue;
      const error=p=>Math.hypot(model.a*p.sx-model.b*p.sy+model.dx-p.tx,model.b*p.sx+model.a*p.sy+model.dy-p.ty);
      const inliers=ps.filter(p=>error(p)<=threshold),sum=inliers.reduce((s,p)=>s+error(p)**2,0);
      if(inliers.length>=2&&(!best||inliers.length>best.inliers.length||(inliers.length===best.inliers.length&&sum<best.error)))best={inliers,error:sum};
    }
    if(!best||best.inliers.length<Math.max(2,Math.ceil(ps.length*.6)))return null;
    const model=fitSimilarityTransform(best.inliers,fitOptions);return model?{...model,inliers:best.inliers.length,outliers:ps.length-best.inliers.length,inlierRatio:best.inliers.length/ps.length}:null;
  }

  // Robust affine calibration: enumerate anchor triples, score reprojection
  // inliers, then refit using the consensus set. This prevents one mis-clicked
  // landmark from poisoning an otherwise sound calibration.
  function estimateAffineRansac(pairs,options={}) {
    if(!Array.isArray(pairs))return null;
    const clean=pairs.filter(p=>p&&[p.sx,p.sy,p.tx,p.ty].every(Number.isFinite));
    if(clean.length<4)return null;
    const threshold=Number.isFinite(options.threshold)?Math.max(.001,options.threshold):.018;
    const maxTrials=Math.max(1,Math.min(2000,Math.floor(options.maxTrials??500)));
    const error=(t,p)=>{const q=applyAffineTransform(t,{x:p.sx,y:p.sy});return q?Math.hypot(q.x-p.tx,q.y-p.ty):Infinity};
    let best=null,trials=0;
    outer: for(let i=0;i<clean.length-2;i++)for(let j=i+1;j<clean.length-1;j++)for(let k=j+1;k<clean.length;k++){
      const model=fitAffineTransform([clean[i],clean[j],clean[k]]);
      if(model){const inliers=clean.filter(p=>error(model,p)<=threshold),sum=inliers.reduce((s,p)=>s+error(model,p)**2,0);
        if(inliers.length>=3&&(!best||inliers.length>best.inliers.length||(inliers.length===best.inliers.length&&sum<best.error)))best={inliers,error:sum};}
      if(++trials>=maxTrials)break outer;
    }
    if(!best||best.inliers.length<Math.max(4,Math.ceil(clean.length*.6)))return null;
    const transform=fitAffineTransform(best.inliers);if(!transform)return null;
    const inlierSet=new Set(best.inliers);
    return {...transform,inliers:best.inliers.length,outliers:clean.length-best.inliers.length,
      inlierRatio:best.inliers.length/clean.length,threshold};
  }
  // Reject delayed/out-of-order telemetry so an old packet cannot move the
  // phone marker backwards or clear a newer position after a reconnect.
  function isTelemetryImageCompatible(next,currentImageKey) {
    return !!next&&typeof next.coordinateImageKey==='string'&&next.coordinateImageKey.length>0&&next.coordinateImageKey===currentImageKey;
  }
  function isTelemetryForCurrentView(next,map,layerId,currentImageKey) {
    return !!next&&next.map===map&&(next.layerId||'')===(layerId||'')&&isTelemetryImageCompatible(next,currentImageKey);
  }
  function isFreshTelemetry(next,current,now=Date.now(),maxAge=1800) {
    if(!next||!Number.isFinite(next.capturedAt)||!Number.isFinite(now)||!Number.isFinite(maxAge)||maxAge<0)return false;
    const age=now-next.capturedAt;
    if(age< -1000||age>maxAge)return false;
    if(current&&Number.isFinite(current.capturedAt)&&next.capturedAt<current.capturedAt)return false;
    return true;
  }
  function clearLivePlayerOnViewChange(player) {
    return player?.source==='PC游戏画面' ? null : player;
  }
  function shouldAcceptTelemetrySource(next,current,now=Date.now(),maxAge=1800) {
    if(!next||typeof next.sourceId!=='string'||!next.sourceId)return false;
    if(!current||current.source!=='PC游戏画面'||typeof current.sourceId!=='string')return true;
    if(next.sourceId===current.sourceId)return true;
    // Keep one live PC source authoritative; only hand over after its marker expires.
    return !isFreshTelemetry(current,null,now,maxAge);
  }
  function isTelemetryAfterSourceLoss(next,lost){
    if(!next||!lost||typeof next.sourceId!=='string'||next.sourceId!==lost.sourceId||
      !Number.isFinite(next.capturedAt)||!Number.isFinite(lost.capturedAt))return true;
    return next.capturedAt>lost.capturedAt;
  }
  function isCurrentTelemetryLoss(lost,current,map,layerId) {
    if(!lost||!current||typeof lost.sourceId!=='string'||lost.sourceId!==current.sourceId||
      !Number.isFinite(lost.capturedAt)||(Number.isFinite(current.capturedAt)&&lost.capturedAt<current.capturedAt))return false;
    if(map!==undefined&&lost.map!==map)return false;
    if(layerId!==undefined&&(lost.layerId||'')!==(layerId||''))return false;
    return true;
  }
  // Stateful guard for mapped player telemetry. A single implausible jump is
  // held as a candidate; a second nearby sample confirms a genuine relocation.
  function createPositionFilter(options={}) {
    const maxStep=Number.isFinite(options.maxStep)?options.maxStep:.16;
    const confirmRadius=Number.isFinite(options.confirmRadius)?options.confirmRadius:.07;
    const alpha=Number.isFinite(options.alpha)?Math.max(.05,Math.min(1,options.alpha)):.65;
    const maxGapMs=Number.isFinite(options.maxGapMs)?options.maxGapMs:1400;
    const requireInitialConfirmation=options.requireInitialConfirmation===true;
    let last=null,pending=null;
    function reset(){last=null;pending=null}
    function update(point){
      if(!point||![point.x,point.y,point.timestamp].every(Number.isFinite)||point.x<0||point.x>1||point.y<0||point.y>1){
        // An unusable frame breaks consecutive confirmation; keep the last accepted
        // position, but never combine candidates from either side of bad telemetry.
        pending=null;
        return null;
      }
      if(point.timestamp<=Math.max(last?.timestamp??-Infinity,pending?.timestamp??-Infinity))return null;
      if(!last){
        if(requireInitialConfirmation){
          if(pending&&point.timestamp>pending.timestamp&&point.timestamp-pending.timestamp<=maxGapMs&&Math.hypot(point.x-pending.x,point.y-pending.y)<=confirmRadius){
            last={x:point.x,y:point.y,timestamp:point.timestamp};pending=null;
            return {...last,accepted:true,confirmed:true};
          }
          pending={x:point.x,y:point.y,timestamp:point.timestamp};
          return {x:point.x,y:point.y,timestamp:point.timestamp,accepted:false,reason:'initial-pending'};
        }
        last={x:point.x,y:point.y,timestamp:point.timestamp};pending=null;
        return {...last,accepted:true,confirmed:false};
      }
      if(point.timestamp-last.timestamp>maxGapMs){
        // After a tracking gap, do not immediately trust a new visual candidate:
        // require a second nearby frame before moving the live marker.
        if(pending&&point.timestamp>pending.timestamp&&point.timestamp-pending.timestamp<=maxGapMs&&Math.hypot(point.x-pending.x,point.y-pending.y)<=confirmRadius){
          last={x:point.x,y:point.y,timestamp:point.timestamp};pending=null;
          return {...last,accepted:true,confirmed:true};
        }
        pending={x:point.x,y:point.y,timestamp:point.timestamp};
        return {x:last.x,y:last.y,timestamp:last.timestamp,accepted:false,reason:'reacquire-pending'};
      }
      const distance=Math.hypot(point.x-last.x,point.y-last.y);
      if(distance>maxStep){
        if(pending&&point.timestamp>pending.timestamp&&Math.hypot(point.x-pending.x,point.y-pending.y)<=confirmRadius){
          // Two nearby samples confirm a real relocation; snap to the confirmed
          // location instead of retaining a permanent offset from the old one.
          last={x:point.x,y:point.y,timestamp:point.timestamp};
          pending=null;
          return {...last,accepted:true,confirmed:true};
        }
        pending={x:point.x,y:point.y,timestamp:point.timestamp};
        return {x:last.x,y:last.y,timestamp:last.timestamp,accepted:false,reason:'jump-pending'};
      }
      pending=null;
      last={x:last.x+(point.x-last.x)*alpha,y:last.y+(point.y-last.y)*alpha,timestamp:point.timestamp};
      return {...last,accepted:true,confirmed:false};
    }
    return {update,reset};
  }
  // Live PC telemetry and A-star path geometry are transient: never restore them from a persisted workspace snapshot.
  function stripLiveTelemetryPlayers(workspace){
    if(!workspace||typeof workspace!=='object'||!workspace.maps||typeof workspace.maps!=='object')return workspace;
    const maps={...workspace.maps};
    for(const [name,map] of Object.entries(maps)){
      if(map&&typeof map==='object'&&(map.player?.source==='PC游戏画面'||Array.isArray(map.routePath))){
        const hadLivePlayer=map.player?.source==='PC游戏画面';
        const hadLivePath=Array.isArray(map.routePath)&&map.routePath.length>0;
        maps[name]={...map,player:hadLivePlayer?null:map.player,routePath:[],routePathSuppressed:map.routePathSuppressed===true||hadLivePlayer||hadLivePath};
      }
    }
    return {...workspace,maps};
  }
  // Smooth compass heading on the unit circle so 359° -> 1° does not average to 180°.
  function createHeadingFilter(options={}) {
    const alpha=Number.isFinite(options.alpha)?Math.max(.05,Math.min(1,options.alpha)):.45;
    let angle=null;
    function reset(){angle=null}
    function update(degrees){
      if(!Number.isFinite(degrees))return null;
      const next=((degrees%360)+360)%360;
      if(angle===null){angle=next;return angle}
      const delta=((next-angle+540)%360)-180;
      angle=((angle+delta*alpha)%360+360)%360;
      return angle;
    }
    return {update,reset};
  }
  // Require continuous, credible background motion before reusing a calibration.
  // A short tracking miss can recover against the last good frame; sustained misses invalidate it.
  function createMotionContinuityGuard(options={}) {
    const minConfidence=Number.isFinite(options.minConfidence)?options.minConfidence:.45;
    const maxFailures=Number.isFinite(options.maxFailures)?Math.max(1,Math.floor(options.maxFailures)):4;
    const maxFailureMs=Number.isFinite(options.maxFailureMs)?options.maxFailureMs:900;
    const maxRms=Number.isFinite(options.maxRms)?Math.max(0,options.maxRms):2.5;
    let failures=0,firstFailureAt=null,lastTimestamp=null,invalidated=false;
    function reset(){failures=0;firstFailureAt=null;lastTimestamp=null;invalidated=false}
    function update(motion,timestamp=Date.now()){
      // Keep elapsed-time checks monotonic even if a caller supplies a stale or invalid clock value.
      const observedAt=Number.isFinite(timestamp)?timestamp:(lastTimestamp??0);
      const monotonicAt=lastTimestamp===null?observedAt:Math.max(lastTimestamp,observedAt);
      lastTimestamp=monotonicAt;
      const valid=!!motion&&Number.isFinite(motion.confidence)&&motion.confidence>=minConfidence&&
        Number.isFinite(motion.dx)&&Number.isFinite(motion.dy)&&Math.abs(motion.dx)<=12&&Math.abs(motion.dy)<=12&&
        (motion.scale===undefined||(Number.isFinite(motion.scale)&&motion.scale>=.7&&motion.scale<=1.4))&&
        (motion.rotation===undefined||(Number.isFinite(motion.rotation)&&Math.abs(motion.rotation)<=.45))&&
        (motion.rms===undefined||(Number.isFinite(motion.rms)&&motion.rms<=maxRms));
      if(valid){reset();return {accepted:true,invalidate:false,failures:0}}
      if(firstFailureAt===null)firstFailureAt=monotonicAt;
      failures++;
      const invalidate=!invalidated&&(failures>=maxFailures||monotonicAt-firstFailureAt>=maxFailureMs);
      if(invalidate)invalidated=true;
      return {accepted:false,invalidate,failures};
    }
    return {update,reset};
  }

  // Validate a fitted calibration against landmarks that were NOT used to fit it.
  // Holdout coordinates use the same source-pixel -> destination-UV convention
  // as fitAffineTransform. A low training RMS alone must never certify a map.
  function validateAffineHoldout(transform,validationPairs,options={}) {
    if(!transform||![transform.a,transform.b,transform.c,transform.d,transform.e,transform.f].every(Number.isFinite))
      return {valid:false,reason:'invalid-transform',count:0};
    if(!Array.isArray(validationPairs))
      return {valid:false,reason:'missing-validation-points',count:0};
    if(validationPairs.length>20)
      return {valid:false,reason:'too-many-validation-points',count:validationPairs.length,maximum:20};
    const pairs=validationPairs.filter(p=>p&&[p.sx,p.sy,p.tx,p.ty].every(Number.isFinite));
    const minimum=Math.max(4,Math.min(20,Math.floor(options.minPoints??4)));
    if(pairs.length<minimum)return {valid:false,reason:'insufficient-validation-points',count:pairs.length,required:minimum};
    if(!Number.isFinite(options.sourceWidth)||!Number.isFinite(options.sourceHeight)||options.sourceWidth<=0||options.sourceHeight<=0)
      return {valid:false,reason:'missing-source-dimensions',count:pairs.length};
    for(const p of pairs){
      if(p.sx<0||p.sx>options.sourceWidth||p.sy<0||p.sy>options.sourceHeight||p.tx<0||p.tx>1||p.ty<0||p.ty>1)
        return {valid:false,reason:'point-out-of-bounds',count:pairs.length};
    }
    if(!hasCalibrationCoverage(pairs,options.sourceWidth,options.sourceHeight,options.coverage||{}))
      return {valid:false,reason:'insufficient-spatial-coverage',count:pairs.length};
    const errors=[];
    for(const p of pairs){
      const predicted=applyAffineTransform(transform,{x:p.sx,y:p.sy});
      if(!predicted)return {valid:false,reason:'non-finite-prediction',count:pairs.length};
      errors.push(Math.hypot(predicted.x-p.tx,predicted.y-p.ty));
    }
    errors.sort((a,b)=>a-b);
    const median=errors.length%2?errors[(errors.length-1)/2]:(errors[errors.length/2-1]+errors[errors.length/2])/2;
    const p95=errors[Math.max(0,Math.ceil(errors.length*.95)-1)];
    const maximum=errors[errors.length-1];
    const maxMedian=Number.isFinite(options.maxMedianError)?options.maxMedianError:.012;
    const maxP95=Number.isFinite(options.maxP95Error)?options.maxP95Error:.025;
    const maxPoint=Number.isFinite(options.maxPointError)?options.maxPointError:.04;
    const valid=median<=maxMedian&&p95<=maxP95&&maximum<=maxPoint;
    return {valid,reason:valid?'ok':'holdout-error-exceeded',count:pairs.length,median,p95,maximum,
      thresholds:{median:maxMedian,p95:maxP95,point:maxPoint},errors};
  }
  root.NovaMinimapVision={isTelemetryImageCompatible,isTelemetryForCurrentView,detectGreenPlayerMarker,detectPlayerArrow,isReliableHeading,fitPreviewDimensions,hasSpatialCoverage,hasCalibrationCoverage,validateAffineHoldout,transformHeading,fitAffineTransform,estimateAffineRansac,fitSimilarityTransform,estimateSimilarityRansac,applyAffineTransform,trackMinimapMotion,trackMinimapSimilarity,rebaseAffineTransform,isFreshTelemetry,isCurrentTelemetryLoss,isTelemetryAfterSourceLoss,shouldAcceptTelemetrySource,clearLivePlayerOnViewChange,stripLiveTelemetryPlayers,createPositionFilter,createHeadingFilter,createMotionContinuityGuard};
})(typeof window!=='undefined'?window:globalThis);
