(function(root){
  'use strict';
  function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
  function routeLength(origin,points){
    let total=0,previous=origin;
    for(const point of points){total+=distance(previous,point);previous=point}
    return total;
  }
  function buildRoute(points,origin){
    const remaining=points.slice(),ordered=[];
    let current=origin||null;
    if(!current&&remaining.length){current=remaining.shift();ordered.push(current)}
    while(remaining.length){
      let bestIndex=0,bestDistance=Infinity;
      for(let i=0;i<remaining.length;i++){
        const candidate=distance(current,remaining[i]);
        if(candidate<bestDistance){bestDistance=candidate;bestIndex=i}
      }
      current=remaining.splice(bestIndex,1)[0];
      ordered.push(current);
    }
    if(origin&&ordered.length>2){
      let improved=true,passes=0;
      while(improved&&passes++<20){
        improved=false;
        for(let i=0;i<ordered.length-1;i++){
          for(let k=i+1;k<ordered.length;k++){
            const before=i===0?origin:ordered[i-1];
            const after=k===ordered.length-1?null:ordered[k+1];
            const oldCost=distance(before,ordered[i])+(after?distance(ordered[k],after):0);
            const newCost=distance(before,ordered[k])+(after?distance(ordered[i],after):0);
            if(newCost+1e-9<oldCost){
              const reversed=ordered.slice(i,k+1).reverse();
              ordered.splice(i,k-i+1,...reversed);
              improved=true;
            }
          }
        }
      }
    }
    return ordered;
  }
  root.NovaRoutePlanner={buildRoute,routeLength,distance};
})(typeof globalThis!=='undefined'?globalThis:this);
