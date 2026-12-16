// Group B. Positions in metres unless specified. Timing in seconds.
OFFICE.extras={
  map:[2.375,-5.5], plate:[14.38,-18.68], hold:5,
  cable:[6.8,-26.05], blackout:5.2, reboot:3.8,
  actors:[
    {model:'ben',x:4.4,z:-7.55,clip:'Celebrate',act:'disco'},
    {model:'grad-student',x:30.3,z:-10.5,clip:'Running',act:'treadmill'},
    {model:'coach',x:8,z:-25,clip:'Level-up',act:'spin'}
  ],
  pan:.34, reach:.24, shove:2, knock:.55,
  aliases:{prop_coat_rack:'coat_rack',server_crash_cart:'crash_cart'}
};
// The 2D Supply Closet. Split both walls before geometry and navigation are built.
(function(layout){
  const y=-1600,h=192;
  // The original coat stand sat in the Executive doorway.
  layout.placements.find(p=>p.id==='coat_rack-199').y=-1352;
  layout.tour.wall=[2112,-1008];
  layout.tour.smash=[730,-728];
  for(const [x,id] of [[1216,'server'],[2208,'executive']]){
    const w=layout.walls.find(w=>w.axis==='y'&&w.x===x&&w.y<y&&w.y+w.height>y+h);
    layout.walls.push({...w,y:y+h,height:w.y+w.height-y-h});
    w.height=y-w.y;
    layout.gates.push({id:'closet-'+id,name:'Supply Closet',sign:'SUPPLIES',age:Infinity,
      fromDistrict:id,toDistrict:'closet',x,y,width:32,height:h});
  }
  layout.floors.push({x:1216,y,width:1024,height:h,material:'wood',secret:true});
  for(const side of ['n','s'])layout.walls.push({axis:'x',style:'office',side,x:1248,
    y:side==='n'?y-32:y+h,width:960,height:32});
  for(const id of ['map','plate','cable'])layout.tour[id]=OFFICE.extras[id].map(n=>n*OFFICE.pixels);
})(OFFICE_LAYOUT);
