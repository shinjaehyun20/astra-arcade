import sharp from 'sharp'
import fs from 'node:fs'
fs.mkdirSync('docs/art',{recursive:true})
for(let i=0;i<5;i++){
 const file='art/'+i+'.png',meta=await sharp(file).metadata()
 const x=i<3?[0,768,1536]:i===3?[0,335,687,1077,1448]:[0,370,748,1175,1536]
 const y=i<3?[0,512,1024]:i===3?[0,352,724,1086]:[0,323,666,1024]
 if(x.at(-1)!==meta.width||y.at(-1)!==meta.height||i>2&&!meta.hasAlpha)throw Error('Check atlas: '+file)
 for(let row=0;row<y.length-1;row++)for(let col=0;col<x.length-1;col++){
  const gutter=i<3?4:0, left=x[col]+gutter,top=y[row]+gutter,width=x[col+1]-left-gutter,height=y[row+1]-top-gutter
  const name=i<3?i*4+row*2+col:'s'+(3*(i-3)+row)+'-'+col
  let image=sharp(file).extract({left,top,width,height})
  if(i>=3){
   const {data,info}=await image.raw().toBuffer({resolveWithObject:true})
   let L=width,T=height,R=0,B=0
   for(let a=0;a<width*height;a++)if(data[4*a+3]>105){
     const x=a%width,y=Math.floor(a/width);L=Math.min(x,L);T=Math.min(y,T);R=Math.max(x,R);B=Math.max(y,B)
   }
   if(B-T<150)throw Error('sprite too short: '+name)
   image=sharp(data,{raw:info}).extract({left:L,top:T,width:R-L+1,height:B-T+1})
  }
  await image.webp({quality:i<3?92:96,alphaQuality:100}).toFile('docs/art/'+name+'.webp')
 }
}
