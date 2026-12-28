// Each street has its own building section, materials, type and light.
// Gate is the half-width of the clear opening. The navigation hull, actors
// and facade all use this same value. Coordinates are metres, +Z to street.
export const venues={
  //       facade     secondary   fine metal  lighting  dark wood   roof lift, opening, rhythm, trade sign
  medieval:    [0xb9a29b,0x4a3146,0xd6a870,0xffce75,0x42283a, .4,1.62, 'nave',  'CANTUS'],
  renaissance: [0xf7cca1,0x994549,0xd99555,0xffdb95,0x582e38, .9,1.91, 'loggia','CANTO'],
  baroque:     [0x761436,0x35142a,0xe9b65a,0xffbd5b,0x29131e, .68,2.06,'loge',  'TEATRO'],
  classical:   [0xffe6c6,0x436078,0xd7a560,0xffdf9a,0x27374b, .78,1.83,'salon', 'CAMERA'],
  romantic:    [0x834938,0x442535,0xe59b56,0xffb552,0x35212b, .35,1.66,'lodge', 'LIED'],
  modern:      [0x718d8b,0x385c64,0xdea660,0xffc974,0x252d49, .46,1.99,'pond', 'REFLETS'],
  contemporary:[0xf3d5c6,0x5a516d,0xf7bd73,0xace6ff,0x352449, 0,1.69,'phase','PHASE'],
  blues:       [0x315460,0x202d38,0xb87b53,0xffbc65,0x332730, .13,1.92,'porch', 'DELTA'],
  jazz:        [0x276166,0x182738,0xda9954,0xffbd65,0x171a2b, .46,1.86,'iron',  'SWING'],
  rock:        [0x961e32,0x1d3041,0xe4d8c4,0xff5652,0x1c1a2a, .26,1.94,'diner', 'ELECTRIC'],
  soul:        [0x803b34,0x3c1e33,0xe2a259,0xffa653,0x321820, .42,1.95,'room',  'RHYTHM'],
  hiphop:      [0x984533,0x193641,0xffb64b,0xffb941,0x172232, .15,2.25,'yard',  'BLOCK'],
  electronic:  [0x143451,0x091c35,0x57c9e6,0x68faff,0x111832, .22,2.22,'filter','PULSE'],
  pop:         [0x993c60,0x502858,0xffce9e,0xff9cbb,0x391635, .79,1.87,'pop',   'CHORUS'],
  vinyl:       [0x4e312e,0x1b343b,0xd99f60,0xffc26c,0x1e1728, .53,1.85,'lathe', 'PHONO'],
  radio:       [0x417476,0x192d35,0xcf8b50,0xffb661,0x271d25, .16,1.79,'dial',  'ON AIR'],
  cassette:    [0x917055,0x58354a,0xffb573,0xff8876,0x33233b, .25,1.73,'loft',  'TAPE'],
  tv:          [0x243364,0x131938,0xb4d2ed,0x5ce9fe,0x151734, .76,2.32,'lens',  'LIVE'],
  film:        [0x5b2135,0x271d2c,0xe5b05e,0xffc363,0x221628, .65,2.1,'screen', 'CINEMA'],
  game:        [0x21244c,0x16152f,0x72ccdb,0x50ffb2,0x0d1124, .34,1.98,'arcade','ARCADE'],
  internet:    [0x30345c,0x212041,0x83c4f8,0x74e5ff,0x180f34, .28,2.07,'grid',  'ONLINE']
};
export function section(id,form,i,open,tall){
  const [wall,second,trim,light,ink,lift,width,style,trade]=venues[id];
  const ceremonial=['abbey','cathedral','belfry','tower','fortress','citadel'].includes(form);
  let h=(tall?5.84:open?3.68:4.09)+lift*(i<3?1:.3)+[0,.24,.49,.14,.31,0][i];
  if(id==='medieval'&&ceremonial)h=5.84;
  if(id==='modern'&&form==='bridge')h=3.98;
  if(form==='diner')h=3.86;
  if(id==='baroque'&&form==='opera')h=6.04;
  const gate=open?2.96:ceremonial?1.95:i===0?width:Math.min(2.25,width+[0,-.17,.16,-.25,-.13,-.06][i]);
  return {wall,second,trim,light,ink,style,trade,gate,h};
}
