const s=(label,query,x,y,event,note='')=>({label,query,x,y,event,note});
const town='Kinosaki Onsen, Toyooka';
const kix='Kansai International Airport Terminal 1';
const kStation='Kinosaki Onsen Station';
const sin='Singapore Changi Airport Terminal 1';
const san='Hanshin Kobe-Sannomiya Station';
const jrSan='JR Sannomiya Station, Kobe';
const nami='Osaka-Namba Station';
export const maps={
20:{style:'regional',caption:'Singapore → Kinosaki',kanji:'到着',water:'Sea of Japan',links:[kix,kStation,'transit',['Shin-Osaka Station']],stops:[
 s('Changi T1',sin,66,257,0,'03:05 SGT'),s('Kansai T1',kix,270,229,0,'10:15 JST'),s('Shin-Osaka','Shin-Osaka Station',407,125,1,'13:06 JST'),s('Kinosaki Station',kStation,570,61,2,'16:50 JST'),s('Canal quarter','Kiyamachi Street, '+town,650,124,4,'17:40 JST')]},
21:{style:'town',caption:'Kinosaki on foot',kanji:'湯の町',water:'Ōtani River',links:['Yakushi Park, '+town,'Ichino-yu, '+town,'walking',['Kinosaki Onsen Ropeway','Kiyamachi Koji, '+town,kStation]],stops:[
 s('Yakushi Park','Yakushi Park, '+town,99,212,1,'09:00'),s('Ropeway','Kinosaki Onsen Ropeway',174,107,6,'10:30'),s('Kiyamachi','Kiyamachi Koji, '+town,330,158,8,'11:15'),s('Straw Craft Museum','Kinosaki Straw Craft Museum',451,207,11,'Flexible'),s('Ekidori','Kinosaki Onsen Station',611,236,17,'14:30'),s('Ichino-yu','Ichino-yu, '+town,420,83,28,'21:00 · public bath')]},
22:{style:'regional',caption:'Kinosaki → Izushi, or Kannabe',kanji:'山と湯',water:'Sea of Japan',alternative:true,links:[kStation,'Kannabe Highlands, Toyooka','transit',[]],stops:[
 s('Kinosaki Onsen',town,605,90,1,'Indoor fallback'),s('Kannabe Highlands','Kannabe Highlands, Toyooka',206,192,0,'Check slope status')]},
23:{style:'regional',caption:'Kinosaki → Kobe',kanji:'神戸',water:'Osaka Bay',links:[kStation,jrSan,'transit',[]],stops:[
 s('Kinosaki Station',kStation,171,78,0,'14:14 JST'),s('JR Sannomiya',jrSan,505,199,0,'16:46 JST'),s('Kobe','Sannomiya, Kobe',605,213,1,'Taxi after arrival')]},
24:{style:'regional',caption:'Sannomiya → Arima Onsen',kanji:'余白',water:'Osaka Bay',stops:[s('Kobe','Kobe, Japan',410,153,null,'Open day')]},
25:{style:'regional',caption:'Shin-Kobe → Motomachi → Harborland',kanji:'余白',water:'Osaka Bay',stops:[s('Kobe','Kobe, Japan',410,153,null,'Open day')]},
26:{style:'regional',caption:'Kobe → Osaka',kanji:'大阪',water:'Osaka Bay',links:[san,nami,'transit',[]],stops:[
 s('Kobe-Sannomiya',san,145,114,0,'Midday · no fixed train'),s('Osaka-Namba',nami,571,170,1,'40–45 min by train')]},
27:{style:'regional',caption:'Osaka Castle → Kuromon → Namba',kanji:'余白',water:'Osaka Bay',stops:[s('Osaka','Osaka, Japan',410,153,null,'Open day')]},
28:{style:'regional',caption:'Osaka → Singapore',kanji:'帰路',water:'Osaka Bay',links:[nami,kix,'driving',[]],stops:[
 s('Osaka','Osaka, Japan',119,77,0,'07:00 JST taxi'),s('Kansai T1',kix,348,144,1,'11:30 JST flight'),s('Changi T1',sin,625,232,1,'17:30 SGT')]},
};
export const transit={
20:{
 0:{from:'03:05',to:'10:15',fromZone:'SGT',toZone:'JST',mode:'Flight',fromPlace:'Changi T1',toPlace:'Kansai T1'},
 1:{from:'12:14',to:'13:06',fromZone:'JST',toZone:'JST',mode:'HARUKA 22',fromPlace:'Kansai Airport',toPlace:'Shin-Osaka'},
 2:{from:'14:05',to:'16:50',fromZone:'JST',toZone:'JST',mode:'Kounotori 13',fromPlace:'Shin-Osaka',toPlace:'Kinosaki Onsen'},
 3:{from:'After arrival',mode:'Free check-in shuttle',fromPlace:'Kinosaki Onsen Station',toPlace:'Nishimuraya Hotel Shogetsutei',detail:'Station arrivals 12:51–18:00 JST'}
},
23:{0:{from:'14:14',to:'16:46',fromZone:'JST',toZone:'JST',mode:'HAMAKAZE 4',fromPlace:'Kinosaki Onsen',toPlace:'JR Sannomiya'}},
26:{0:{from:'Around noon',mode:'Hanshin Rapid Express',fromPlace:'Kobe-Sannomiya → Osaka-Namba',detail:'No fixed train in the sheet · allow 40–45 min'}},
28:{
 0:{from:'07:00',fromZone:'JST',mode:'Taxi · target time',fromPlace:'Osaka → Kansai T1',detail:'Allow 50–65 min'},
 1:{from:'11:30',to:'17:30',fromZone:'JST',toZone:'SGT',mode:'Flight',fromPlace:'Kansai T1',toPlace:'Changi T1'}
}};
export const accents={20:'kinosaki-station',21:'canal',22:'kannabe',23:'kobe',24:'kobe',25:'kobe',26:'namba',27:'namba',28:'changi'};
export function photoKey(x,day,i){
 if(day===20&&i<4)return ['changi','haruka','kounotori','kinosaki-station'][i];
 if(day===23)return i===0?'kinosaki-station':'kobe';
 if(day===26)return 'namba';
 if(day===28)return 'kix';
 const name=x.name.toLowerCase();
 return [
 [/willow|otani|canal/,'canal'],[/kiyamachi street|return to town/,'kiyamachi'],
 [/motoyu/,'motoyu'],[/ropeway/,'ropeway'],[/straw craft museum/,'straw'],
 [/mandara/,'mandara'],[/ichino/,'ichino'],[/yunosato/,'yunosato'],
 [/kannabe/,'kannabe'],
 ].find(([r])=>r.test(name))?.[1];
}
