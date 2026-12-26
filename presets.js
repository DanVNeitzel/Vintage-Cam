// Os nomes, anos e referências de cor seguem o catálogo dos prints.
// id visual = índice + 1. Não reordenar esta lista sem atualizar as imagens.
// grão, exposição (EV), brilho, contraste, vinheta, luz, desfoque, poeira,
// saturação, calor, matiz, pretos levantados, tipo de luz, tipo de poeira.
const data = [
 [0,'Fotomatik SQ6',2018,'Pastel instant dream','Pastel suave e sonhador','Filme instantâneo quadrado','efdecb',18,0,12,80,35,50,0,0,81,6,3,4,0,1],
 [1,'Kodaq Ektar H-35',2022,'Lo-fi golden grain','Grão dourado lo-fi','Meio quadro · 35 mm','f3d6ac',35,0,3,109,24,15,2,10,112,18,1,7,1,1],
 [2,'Lomofaria Diana F+',2007,'Dream chaos lo-fi','Cores vibrantes e foco suave','Câmera de brinquedo · médio formato','c2dcd4',28,-.2,2,119,73,36,15,14,132,-4,7,5,4,3],
 [3,'Lumixa M10-P',2021,'Ghost white clinical','Brancos frios e precisos','Telêmetro digital','eacac1',4,.2,6,108,10,0,0,0,69,-6,-1,1,0,1],
 [4,'Nikkor Z-fc',2021,'Modern retro warm','Retrô quente e moderno','Digital sem espelho','d3dae0',10,0,2,107,15,0,0,0,109,8,0,3,0,1],
 [5,'Rykoh GR-IIIx',2021,'Gritty urban snap','Grão urbano e contraste','Compacta de rua','ded2e4',42,-.2,-1,131,28,0,0,4,63,-4,1,7,0,4],
 [6,'Rolleva 35-SE',1979,'Chrome pocket elegance','Cromado suave','Compacta de bolso · 35 mm','c7dbe5',16,.1,3,104,20,6,1,6,90,-5,-2,6,3,1],
 [7,'Holva 120-N',1981,'Beautiful broken chaos','Luz vazada e bordas escuras','Câmera de plástico · filme 120','e6d4ba',39,-.3,0,121,78,56,19,27,117,9,5,8,1,3],
 [8,'Olymica PEN-F',2016,'Cinematic color master','Cores de cinema','Digital sem espelho','d9dbcb',12,0,0,113,23,0,0,0,120,2,-3,3,0,1],
 [9,'Konixa Auto S3',1973,'Champagne Hexanon soul','Dourado champanhe','Telêmetro · 35 mm','eadbc3',20,.1,4,96,26,10,2,8,91,13,1,10,2,1],
 [10,'Vegara C90',1994,'Neon chrome city','Neon e cromo','Compacta com flash','efd0bb',27,-.2,1,125,32,29,1,8,133,-9,9,3,4,2],
 [11,'Afra 66',1962,'Sun-baked safari gold','Sol dourado','Filme de médio formato','e1d9c9',30,.2,6,101,27,25,4,15,97,23,-4,12,2,5],
 [12,'Bellanova W-1',1987,'Creamy cinematic vows','Cinema em tons de creme','Camcorder · fotografia','d3d9d9',17,.3,7,84,19,12,12,4,70,10,6,8,0,2],
 [13,'Canolite Q17-C',1972,'Cool silver reportage','Prata fria documental','Telêmetro de rua','d3d6cb',22,-.1,1,117,24,0,0,7,45,-8,-2,4,3,4],
 [14,'Noctra D81',1981,'LCD amber two-tone','LCD âmbar em dois tons','Tela de cristal líquido','e1d0b4',13,0,-3,119,26,0,3,5,0,0,0,0,0,2],
 [15,'Fadex Retro 200',1984,'Washed memory album','Memórias desbotadas','Filme colorido · ISO 200','bcdadf',34,.1,6,79,29,27,6,30,68,7,4,19,1,5],
 [16,'Verdelle GY-1',1978,'Chartreuse vintage drift','Verde amarelado vintage','Compacta analógica','cee0cd',25,.1,3,95,30,18,3,12,93,12,-13,11,2,1],
 [17,'Blackwood BX-3',1989,'Charcoal editorial snap','Carvão editorial','Telêmetro com madeira','dfcbba',30,-.3,0,124,38,0,0,5,28,3,0,5,0,4],
 [18,'Terralog F1',1991,'Balanced filmic daylight','Luz do dia equilibrada','Reflex de filme','d9d7c1',16,0,0,103,17,4,0,4,104,3,0,3,0,1],
 [19,'Hanami RF35',1976,'Warm blossom portrait','Retrato rosado e quente','Instantânea de retrato','efd0d3',15,.2,7,90,22,16,8,2,94,9,12,8,0,1],
 [20,'Roadmax XM',1983,'Dust storm apocalypse','Tempestade de poeira','Compacta de viagem','dcc7ac',44,-.3,-2,127,57,36,5,69,72,26,-2,10,2,5],
 [21,'Onika C4',1988,'Mono olive noir','Monocromático oliva','Monocromática','d4d9be',32,-.2,-2,120,42,0,0,16,0,6,-7,7,0,4],
 [22,'Bluematic S2',1986,'Cold cobalt dusk','Crepúsculo azul-cobalto','Compacta digital','c5d2e6',21,-.3,0,113,32,16,2,4,106,-24,5,5,3,1],
 [23,'Ramazin RF-12',1975,'Muted festival cinema','Cinema em tons suaves','Compacta com zoom','ded9ce',27,.1,1,92,23,19,5,13,65,2,-5,13,3,3],
 [24,'Negaflex 100C',1990,'Clean analog negative','Negativo analógico limpo','Filme colorido · ISO 100','f3dfaf',11,0,0,102,12,0,0,0,101,4,-2,6,0,1],
 [25,'Moodmatic',1985,'Shadow velvet romance','Sombras aveludadas','Instantânea clássica','e1c6bb',24,-.3,-2,114,51,20,7,10,89,12,9,11,4,4],
 [26,'Sem preset',0,'Original','Imagem original','Original','e5dbcb',0,0,0,100,0,0,0,0,100,0,0,0,0,1]
];
export const cameras=data.map(([id,name,year,look,desc,type,color,noise,ev,brightness,contrast,vignette,leak,blur,dust,sat,warm,tint,fade,lightStyle,dustStyle])=>({
 id,name,year,look,desc,type,color:'#'+color,src:'images/'+(id+1)+'.webp',
 params:{noise,ev,brightness,contrast,vignette,leak,blur,dust,sat,warm,tint,fade,lightStyle,dustStyle,amber:id===14}
}));

export const originalPresetId=26;
export const cameraById=new Map(cameras.map(camera=>[camera.id,camera]));
export const catalogCameras=cameras.filter(camera=>camera.id!==originalPresetId);
