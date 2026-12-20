(async () => {
  const canvas = document.querySelector("#visitors canvas"), ctx = canvas.getContext("2d");
  const spin = document.querySelector("#spin"), list = document.querySelector("#countries");
  const totals = document.querySelector("#totals");
  const g = APRLGeo, projection = g.geoOrthographic().translate([450,450]).scale(400);
  const path = g.geoPath(projection,ctx), grid = g.geoGraticule10();
  const sea = ctx.createRadialGradient(320,240,10,450,450,405);
  sea.addColorStop(0,"#265587");
  sea.addColorStop(.88,"#112c51");
  sea.addColorStop(1,"#295785");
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
    shape({type:"Sphere"},sea,"#8fc9ff");
    ctx.shadowBlur=0;
    shape(grid,null,"#a2d4ff32");
    shape(world,"#49759a","#234769");
    for(const row of rows) if(row.country) shape(row.country,row.id===active?"#83dbdd":"#6198bc","#24496e");
    for(const point of markers) {
      if(g.geoDistance(point,[lon,lat])>Math.PI/2) continue;
      const [x,y]=projection(point);
      for(const [radius,color] of [[12,"#45ffdb55"],[7,"#49e6c7"],[3.5,"white"]]) {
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
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    drag=[e.clientX,e.clientY,lon,lat];
    rotate(false);
    select(null);
  };
  canvas.onpointermove=e=>{
    if(!drag) return;
    lon=drag[2]-(e.clientX-drag[0])*150/(zoom*canvas.clientWidth);
    lat=Math.max(-85,Math.min(85,drag[3]+(e.clientY-drag[1])*150/(zoom*canvas.clientWidth)));
    draw();
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    rotate(spinning);
  }).observe(canvas);
})();
