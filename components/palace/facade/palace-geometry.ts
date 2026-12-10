// All architectural layers and calligraphy share this authored elevation.
export const elevation = { pavilion: {left:328,right:472,top:132,bottom:194}, roofY:217, balconyY:279, baseY:352, flagTop:60, groundY:414 };
const mouth = "M330 134Q398 130 470 134L470 192Q400 195 330 192Z";
const three = ["M130 217Q400 214 670 217", "M100 279Q400 276 700 279", "M70 352Q400 348 730 352"];
const king = [...three,"M400 217Q398 284 400 352"];
export const characterStrokes: {d:string;width:number}[][] = [
 [{d:mouth,width:8}],
 [{d:mouth,width:8},{d:"M400 60Q398 205 400 352",width:9}],
 three.map((d,i)=>({d,width:8+i*2})),
 king.map((d,i)=>({d,width:i===3?9:8+i*2})),
 [...king.map((d,i)=>({d,width:i===3?9:8+i*2})),{d:"M415 69Q426 76 435 90",width:13}],
 [
  {d:"M215 217Q186 221 166 233L166 336",width:10},
  {d:"M313 219V336M487 219V336",width:10},
  {d:"M585 217Q614 221 634 233L634 336",width:10},
  {d:"M166 257H237M263 257H313M487 257H537M563 257H634",width:9},
  {d:"M166 298H237M263 298H313M487 298H537M563 298H634",width:9},
  {d:"M359 344V279H432V344",width:8},
  {d:"M373 296H418",width:6},
  {d:"M377 311H414V334H377Z",width:7},
  {d:three[2],width:12},
  {d:"M350 363Q323 392 278 414",width:11},
  {d:"M450 363Q484 395 530 414",width:12},
 ],
];
