/* Sample cluster for the prototype: made-up sellers, history, a messy stock sheet and the accuracy test set. */
export const BASE=[
 {id:'s1',name:'Shree Bearing House',kind:'dealer',km:2.1,deg:40,rel:.92,age:0,items:[['SKF 6205-2RSH',6],['SKF 6204 2RS',4],['6305 ZZ C3',2],['Fenner B-52 V belt',3]]},
 {id:'s2',name:'Vidarbha Power Transmission',kind:'dealer',km:3.4,deg:112,rel:.86,age:2,items:[['SKF 6205-2RSH/C3',10],['V-Belt B 54',5],['Belt SPZ 1000',4],['Oil seal 35x52x7',8]]},
 {id:'s3',name:'Hingna Electricals',kind:'dealer',km:1.6,deg:205,rel:.8,age:0,items:[['6205 2RS NBC',3],['Contactor 32A 415V coil',2],['Contactor 40A 415V',1],['Brg 6206 sealed',2]]},
 {id:'s4',name:'Om Industrial Spares',kind:'dealer',km:5.8,deg:300,rel:.7,age:5,items:[['6205-2RS1 SKF',8],['a-42 vbelt',6],['6305 2RS C3',3]]},
 {id:'s5',name:'Kalpak Auto Components',kind:'factory',mode:'Surplus',km:.9,deg:160,rel:.78,age:1,items:[['Brg 25x52x15 sealed',2],['3 HP motor 1440 RPM',1]]},
 {id:'s6',name:'Deccan Forge',kind:'factory',mode:'Pool',km:3,deg:250,rel:.88,age:2,items:[['6205 bearing',2],['Contactor 32A 415V',1],['5 HP motor 1440 rpm',1]]},
 {id:'s7',name:'Sai Motor Rewinding',kind:'repair',km:2.6,deg:78,rel:.9,age:0,fix:'Motor rewinding, usually same or next day',items:[]},
 {id:'s8',name:'Patil Engineering Works',kind:'repair',km:4.4,deg:18,rel:.85,age:0,fix:'Shaft, pulley and housing machining',items:[]},
 {id:'s9',name:'Nagpur Belt Centre',kind:'dealer',km:7.5,deg:340,rel:.82,age:1,items:[['B52 FENNER',12],['B-52 Gates',4],['SPA 1250 belt',3]]},
 {id:'s10',name:'Butibori Bearing Mart',kind:'dealer',km:12.5,deg:140,rel:.75,age:3,items:[['6205 2RS ZKL',20],['6204 ZZ',15]]},
 {id:'s11',name:'Mahalaxmi Plastics',kind:'factory',mode:'Surplus',km:2.8,deg:325,rel:.6,age:9,items:[['ball bearing 6204',3],['V belt A42',2]]}
];

export const SAMPLEORD=[{part:'6204-2RS bearing',seller:'Shree Bearing House',tth:34,sample:1},{part:'V-belt B-54',seller:'Vidarbha Power Transmission',tth:52,sample:1},{part:'Contactor 32 A',seller:'Hingna Electricals',tth:27,sample:1}];
export const SAMPLEMISS=[{q:'Proximity sensor M18 PNP',when:'sample',km:10},{q:'Gear coupling 42 mm',when:'sample',km:10}];

export const SAMPLESHEET=[['Sr','Item Discription','Make','Bal Qty','Rack'],[1,'SKF 6205 ZZ','',4,'R2'],[2,'Brg 25x52 sealed','',2,'R2'],[3,'6205-2RS','NBC',6,'R3'],[4,'V Belt B52','Fenner',5,'B1'],[5,'fenner b-52','',2,'B1'],[6,'6305 2rs c3','SKF',3,'R4'],[7,'ball bearing 6204','',7,'R2'],[8,'Contactor 32A 415V AC coil','Schneider',2,'E1'],[9,'oil seal 35x52x7','',10,'S1'],[10,'Grease gun','',1,'T1'],[11,'MCB 16A','',4,'E2'],[12,'Brg 6206 zz','',3,'R2'],[13,'LC1D32 contector','Schneider',1,'E1'],[14,'bearing 30 bore 72 od rubber','',2,'R3'],[15,'seal 40*62*8 oil','',6,'S1']];

export const TSAMPLE=`SKF 6205-2RSH,6205-2RSH
6205 ZZ,6205-ZZ
brg 6205 2rs nbc,6205-2RS
Bearing 25x52x15 sealed,6205-2RS
6305 2RS C3,6305-2RS/C3
ball brg 6204,6204
6204-ZZ FAG,6204-ZZ
BRG.6206 Z Z,6206-ZZ
6203 rubber seal both side,6203-2RS
deep groove bearing bore 30 OD 62,6206
bearing 30 x 72,6306
SKF 6207 2Z,6207-2Z
SKF 6205-2RS1,6205-2RS1
6305ZZC3,6305-ZZ/C3
brg 25 id 52 od,6205
6206 2 rs,6206-2RS
bearing 6308,6308
बेयरिंग 6205 2RS,6205-2RS
bearing chhota 6204 wala,6204
fenner B52,B-52
V belt B-54,B-54
A 42 vbelt,A-42
SPZ 1000 belt,SPZ-1000
Gates b 52,B-52
belt for blower B fifty two,B-52
V-belt C-90,C-90
belt SPA1250,SPA-1250
fan belt A-36 dunlop,A-36
pulley belt b 60 no.,B-60
contactor 32A 415V coil,CTR 32A 415V
Schneider LC1D32 contactor,CTR 32A
contactor 40 amp,CTR 40A
contactor 9A 230V,CTR 9A 230V
oil seal 35x52x7,SEAL 35x52x7
seal 40*62*8 oil,SEAL 40x62x8
oil seal 25 x 40 x 7,SEAL 25x40x7
3 HP motor 1440 RPM,MOTOR 3HP 1440RPM
motor 2.2 kw 1440,MOTOR 3HP 1440RPM
5hp 4 pole motor,MOTOR 5HP
7.5 hp motor,MOTOR 7.5HP`;

export const PH=[
 {t:'SKF 6205-2RS',n:'Seized bearing',svg:`<svg viewBox="0 0 90 64"><circle cx="45" cy="32" r="28" fill="#9aa3ad"/><circle cx="45" cy="32" r="21" fill="#5d6670"/><circle cx="45" cy="32" r="13" fill="#c9cfd5"/><circle cx="45" cy="32" r="8" fill="#2b3036"/><path d="M27 20 A21 21 0 0 1 63 20" fill="none" stroke="#e2e6ea" stroke-width="1"/><text x="45" y="11" font-size="6.5" text-anchor="middle" fill="#fff" font-family="sans-serif">SKF 6205-2RS</text></svg>`},
 {t:'FENNER B-52',n:'Snapped V-belt',svg:`<svg viewBox="0 0 90 64"><path d="M14 18 Q45 4 76 18 Q88 32 76 46 Q45 60 20 46" fill="none" stroke="#2b2b2b" stroke-width="7" stroke-linecap="round"/><path d="M20 46 l-6 6 M20 46 l-8 -1" stroke="#2b2b2b" stroke-width="3"/><text x="47" y="16" font-size="6" fill="#ddd" text-anchor="middle" font-family="sans-serif">FENNER B-52</text></svg>`},
 {t:'Motor 3 HP 1440 RPM 415 V',n:'Burnt motor plate',svg:`<svg viewBox="0 0 90 64"><rect x="6" y="8" width="78" height="48" rx="4" fill="#b8bec4" stroke="#6b737b"/><rect x="12" y="14" width="66" height="36" rx="2" fill="#e6e8ea"/><text x="45" y="25" font-size="6.5" text-anchor="middle" font-family="sans-serif" fill="#222">3 HP · 2.2 kW</text><text x="45" y="35" font-size="6.5" text-anchor="middle" font-family="sans-serif" fill="#222">1440 RPM · 415 V</text><text x="45" y="45" font-size="5.5" text-anchor="middle" font-family="sans-serif" fill="#555">3-PH IND. MOTOR</text></svg>`}
];

