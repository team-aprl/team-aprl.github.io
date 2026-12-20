(async () => {
  const canvas = document.querySelector("#visitors canvas"), ctx = canvas.getContext("2d");
  const spin = document.querySelector("#spin"), list = document.querySelector("#countries");
  const totals = document.querySelector("#totals");
  const g = APRLGeo, projection = g.geoOrthographic().translate([450,450]).scale(400);
  const path = g.geoPath(projection,ctx), grid = g.geoGraticule10();
  function ocean(scale) {
    const sea = ctx.createRadialGradient(450-130*scale,450-210*scale,10*scale,450,450,405*scale);
    sea.addColorStop(0,"#265587");
    sea.addColorStop(.88,"#112c51");
    sea.addColorStop(1,"#295785");
    return sea;
  }
  const sea=ocean(1);
  let world, points, rows, markers, zoom=1, lon=115, lat=23, active, drag, timer, visible;
  let spinning = !matchMedia("(prefers-reduced-motion: reduce)").matches;

  function shape(data,fill,stroke) {
    ctx.beginPath();
    path(data);
    if(fill) { ctx.fillStyle=fill; ctx.fill(); }
    ctx.strokeStyle=stroke;
    ctx.stroke();
  }
  function draw() {
    projection.scale(400*zoom).rotate([-lon,-lat]);
    ctx.clearRect(0,0,900,900);
    ctx.shadowBlur=34;
    ctx.shadowColor="#53b5ff88";
    shape({type:"Sphere"},zoom===1 ? sea : ocean(zoom),"#8fc9ff");
    ctx.shadowBlur=0;
    shape(grid,null,"#a2d4ff32");
    shape(world,"#49759a","#234769");
    for(const row of rows) if(row.country) shape(row.country,row.id===active?"#83dbdd":"#6198bc","#24496e");
    for(const point of markers) {
      if(g.geoDistance(point,[lon,lat])>Math.PI/2) continue;
      const [x,y]=projection(point);
      for(const [radius,color] of [[14,"#45ffdb55"],[9,"#07566d"],[6.5,"#49e6c7"],[3.5,"white"]]) {
        ctx.beginPath();
        ctx.arc(x,y,radius,0,2*Math.PI);
        ctx.fillStyle=color;
        ctx.fill();
      }
    }
  }
  function rotate(on) {
    spinning=on;
    spin.textContent=on?"Pause rotation":"Resume rotation";
    clearInterval(timer);
    if(on && visible) timer=setInterval(()=>{lon-=.2; draw();},50);
  }
  function select(id) {
    active=id;
    for(const button of list.children) button.setAttribute("aria-pressed",String(button.dataset.id===id));
    draw();
  }
  const names = new Intl.DisplayNames(["en"], {type:"region"});
  async function refresh(result) {
    const payload = await result;
    const data = payload?.countries ?? payload;
    markers = payload?.markers ?? [];
    if(!data) throw Error();
    rows=Object.entries(data).map(([id,count])=>{
      const [numeric,x,y]=points[id] || [];
      const country=numeric && world.features.find(f=>f.id===numeric);
      const point=country ? g.geoCentroid(country) : x == null ? null : [x,y];
      return {id,count,country,point};
    }).sort((a,b)=>b.count-a.count);
    const total=rows.reduce((sum,r)=>sum+r.count,0);
    const n=rows.filter(row=>row.point).length;
    totals.textContent=total.toLocaleString("en-US")+(total===1?" visitor":" visitors")+
      (n?" across "+n+(n===1?" country":" countries"):"");
    list.replaceChildren();
    for(const row of rows) {
      const button=document.createElement("button");
      button.dataset.id=row.id;
      button.append(row.point ? names.of(row.id) : "Unknown");
      button.disabled=!row.point;
      const bar=document.createElement("i");
      bar.style.width=100*row.count/rows[0].count+"%";
      const value=document.createElement("b");
      value.textContent=row.count.toLocaleString("en-US");
      button.append(bar,value);
      button.onclick=()=>{
        rotate(false);
        [lon,lat]=row.point;
        // Fit the selected country in the canvas, including small countries.
        let extent=0;
        function measure(coords) {
          if(typeof coords[0]==="number") extent=Math.max(extent,g.geoDistance(row.point,coords));
          else coords.forEach(measure);
        }
        if(row.country) measure(row.country.geometry.coordinates);
        zoom=extent ? Math.min(20,1/Math.sin(Math.min(extent,Math.PI/2))) : 6;
        select(row.id);
      };
      list.append(button);
    }
    select(active);
  }
  try {
    const atlas=await (await fetch("/countries-110m.json")).json();
    world=g.feature(atlas,atlas.objects.countries);
    points=await (await fetch("/globe-points.json")).json();
    await refresh(window.aprlViews.initial);
  } catch {
    totals.textContent="Visitor totals temporarily unavailable.";
    spin.hidden=true;
    return;
  }
  window.addEventListener("focus",()=>refresh(window.aprlViews.read()).catch(()=>{}));
  spin.onclick=()=>{zoom=1; select(null); rotate(!spinning);};
  function pointer(e) {
    const rect=canvas.getBoundingClientRect();
    return [(e.clientX-rect.left)*900/rect.width,(e.clientY-rect.top)*900/rect.height];
  }
  const onGlobe=([x,y])=>Math.hypot(x-450,y-450)<=400*zoom;

  // Solve the orthographic rotation that keeps a geographic anchor under the cursor.
  function follow([longitude,latitude],[px,py]) {
    const rad=Math.PI/180, phi=latitude*rad;
    const x=(px-450)/(400*zoom), y=(450-py)/(400*zoom);
    const z=Math.sqrt(Math.max(0,1-x*x-y*y));
    const delta=Math.asin(Math.max(-1,Math.min(1,x/Math.cos(phi))));
    lon=longitude-delta/rad;
    const tilt=Math.atan2(Math.sin(phi),Math.cos(phi)*Math.cos(delta))-Math.atan2(y,z);
    lat=Math.max(-90,Math.min(90,tilt/rad));
  }
  canvas.addEventListener("wheel",e=>{
    const pos=pointer(e);
    if(!onGlobe(pos) || !e.deltaY || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const pixels=e.deltaY*(e.deltaMode===1 ? 16 : e.deltaMode===2 ? canvas.clientHeight : 1);
    const next=Math.max(1,Math.min(64,zoom*Math.exp(-pixels*.0025)));
    if(next===zoom) return;
    rotate(false);
    const anchor=projection.invert(pos);
    zoom=next;
    follow(anchor,pos);
    draw();
    if(drag) drag.anchor=projection.invert(pos);
  },{passive:false});
  canvas.onpointerdown=e=>{
    const pos=pointer(e);
    if(e.button!==0 || drag || !onGlobe(pos)) return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,anchor:projection.invert(pos)};
    rotate(false);
    select(null);
  };
  canvas.onpointermove=e=>{
    if(drag?.id!==e.pointerId) return;
    follow(drag.anchor,pointer(e));
    draw();
  };
  canvas.onlostpointercapture=e=>{if(drag?.id===e.pointerId) drag=null;};
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    rotate(spinning);
  }).observe(canvas);
})();
