// Architecture, principal fixture, resident's work and supporting musician.
// The index follows districtFor so map travel, music and the journal stay paired.
const book={
  medieval:'abbey:choir:chant:chant belfry:bells:rope:rope cathedral:rose:chant:harp scriptorium:manuscript:scribe:chant tower:winch:rope:lute market:candles:candle:harp',
  renaissance:'dome:choir:chant:lute pergola:roses:chant:flute fountain:water:dance:lute belfry:bells:rope:flute glass:roses:gardener:lute atelier:strings:artisan:lute',
  baroque:'opera:curtains:voice:bow palazzo:gondola:bow:lute basilica:organ:organ:trumpet fly:winch:rope:bow dock:gondola:artisan:lute workshop:bellows:artisan:organ',
  classical:'rotunda:orchestra:conduct:bow salon:piano:piano:bow pergola:strings:bow:flute foyer:orchestra:bow:bow atelier:piano:piano:flute library:manuscript:scribe:bow',
  romantic:'chalet:fire:voice:piano fortress:watch:listen:bow throne:fire:harp:trumpet lodge:post:scribe:flute tower:watch:listen:bow opera:curtains:artisan:harp',
  modern:'bridge:lilies:flute:harp tent:fire:dance:drum observatory:orrery:listen:flute atelier:easel:paint:harp tent:skins:drum:drum polar:orrery:console:flute',
  blues:'cabin:boat:guitar:guitar tavern:piano:piano:guitar club:stacks:electric:piano dock:boat:artisan:guitar workshop:amps:artisan:electric garage:strings:artisan:guitar',
  jazz:'balcony:brass:conduct:trumpet cellar:brass:sax:drum station:train:piano:sax balcony:brass:trumpet:sax cellar:skins:drum:piano station:train:scribe:trumpet',
  rock:'diner:jukebox:serve:electric arena:stacks:electric:drum garage:stacks:electric:bass garage:wheels:drum:electric rig:stacks:console:bass press:posters:paint:electric',
  soul:'studio:booth:sing:organ dock:organ:console:organ disco:mirror:bass:sing booth:booth:sing:sing atelier:organ:organ:bass rig:mirror:console:sing',
  hiphop:'brick:mural:decks:dance loft:samples:console:decks roof:dish:sing:decks court:hoop:dance:decks warehouse:records:sort:decks radio:dish:console:sing',
  electronic:'glass:patch:synth:synth warehouse:laser:decks:decks prism:ice:synth:synth factory:patch:artisan:synth plant:laser:dance:decks polar:ice:console:synth',
  pop:'loft:awards:piano:sing arena:mirror:sing:dance boulevard:screens:dance:sing booth:booth:sing:piano stands:flags:sing:dance glass:screens:console:sing',
  vinyl:'atelier:gramophone:artisan:guitar shop:records:sort:decks disco:records:decks:decks factory:press:artisan:guitar atelier:easel:paint:decks booth:samples:console:decks',
  radio:'lounge:wireless:listen:piano ship:mast:decks:sing radio:dish:sing:console roof:mast:artisan:console ship:wireless:console:sing booth:switch:console:sing',
  cassette:'loft:tape:console:guitar station:train:listen:guitar mail:post:sort:decks workshop:tape:artisan:guitar shop:phones:artisan:synth mail:tape:console:decks',
  tv:'broadcast:camera:console:sing video:screens:console:synth pier:holo:conduct:synth rig:camera:camera:sing workshop:bars:artisan:synth dock:holo:console:decks',
  film:'palace:steps:dance:piano cinema:projector:console:bow dune:boom:record:drum salon:mirror:dance:piano lab:reels:artisan:bow tent:sand:record:drum',
  game:'arcade:cabinets:play:synth citadel:throne:listen:trumpet jungle:falls:flute:drum workshop:boards:artisan:synth throne:orchestra:conduct:bow bridge:falls:listen:flute',
  internet:'cafe:desktops:console:decks vault:servers:console:synth boulevard:holo:camera:sing plant:servers:artisan:synth library:screens:console:synth lab:wave:console:decks'
};
const outdoor='pergola market fountain dock bridge tent roof court pier jungle dune stands arena rig'.split(' ');
const tall='abbey belfry cathedral tower opera basilica throne glass palace vault plant arena citadel'.split(' ');
const instruments=new Set('lute electric guitar bass organ bow drum decks harp flute trumpet sax piano synth chant sing voice'.split(' '));
export function buildings(id,sites){
  return book[id].split(' ').map((slot,i)=>{
    const [form,fixture,job,partner]=slot.split(':');
    const voice=fixture==='bells'?'rope':instruments.has(job)?job:partner;
    const [x,z]=sites[i],open=outdoor.includes(form);
    const w=8+(open?.4:i%3*.26),d=open?5.9:6.6+(i%2)*.52;
    return {x,z:z-1.39,w,d,h:tall.includes(form)?5.84:open?3.6:4.1+(i%3)*.31,site:i,form,fixture,job,partner,voice,open,
      title:districtFor(id,i).name,gate:open?2.96:form==='abbey'||form==='cathedral'?1.95:1.49};
  });
}
