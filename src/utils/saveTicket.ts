import { scenes } from './rail';

export async function saveTicket(source: HTMLElement, download: HTMLButtonElement) {
  const { station, title, date, no, stop } = source.dataset;
  download.disabled = true;
  download.textContent = '正在印票…';
  try {
    // Keep this a real, portable ticket. No outside services or personal data.
    const image = new Image();
    const special = no === '0';
    const night = document.documentElement.dataset.theme === 'dark';
    image.src = special ? '/rail/orange.svg' : night ? '/rail/islands-night.webp' : '/rail/islands.webp';
    await Promise.all([image.decode(), document.fonts.ready]);
    const paper = document.createElement('canvas');
    paper.width = 1330;
    paper.height = 630;
    const ctx = paper.getContext('2d')!;
    const ink = '#142841';
    const red = '#b83823';
    const style = getComputedStyle(source);
    const font = style.getPropertyValue('--pixel');
    const sans = style.getPropertyValue('--font-sans');
    const mono = style.getPropertyValue('--arcade');
    const rect = (x: number,y: number,w: number,h: number,color=ink) => {
      ctx.fillStyle = color;
      ctx.fillRect(x,y,w,h);
    };
    const label = (s:string, x:number, y:number, face:string, color=ink) => {
      ctx.font = face;
      ctx.fillStyle = color;
      ctx.fillText(s,x,y);
    };
    const serial = 'KY' + no!.padStart(3,'0');
    rect(0,0,1330,630,ink);
    rect(7,7,1316,616,'#fff8df');
    rect(7,7,1316,100,special ? '#ffb642' : '#ffcf59');
    rect(0,102,1330,6);
    label('坤舆铁道',44,75,'54px '+font);
    label(special ? 'ISLAND PASS' : 'KUNYU RAILWAY',325,72,'34px '+mono);
    label(serial,1064,72,'44px '+mono);
    label('海风站',46,244,'88px '+font);
    rect(362,208,126,6);
    for(let i=0;i<6;i++) {
      rect(476-i*6,207-i*5,10,7);
      rect(476-i*6,207+i*5,10,7);
    }
    ctx.font = '88px ' + font;
    ctx.fillText(station!,533,244,360);
    label(date! + '    /    GEOSYNTAX',49,314,'33px '+mono);
    rect(50,352,812,3);
    // Balance long titles and avoid isolating punctuation or a couple of characters.
    ctx.font = '650 33px ' + sans;
    const width = ctx.measureText(title!).width;
    const rows = Math.min(3, Math.ceil(width / 810));
    const target = Math.min(810, Math.ceil(width / rows) + 12);
    let line = '', y = 425, row = 1;
    for (const c of title!) {
      const atBreak = special ? line.endsWith('。') : ctx.measureText(line + c).width > target;
      if (row < rows && atBreak && !'。，：、！？）》】”'.includes(c)) {
        ctx.fillText(line,50,y,816);
        line = '';
        y += 49;
        row++;
      }
      line += c;
    }
    ctx.fillText(line,50,y,816);
    label('坤舆格物轩   ·   ' + new URL(document.querySelector<HTMLLinkElement>('link[rel=canonical]')!.href).host,50,578,'25px '+sans);
    for (let yy=5;yy<630;yy+=22) rect(916,yy,4,14);
    rect(967,148,310,283);
    if (special) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(image,32,0,416,380,972,153,300,273);
    } else {
      const [sx,sy] = scenes[Number(stop)];
      ctx.drawImage(image,sx,sy,360,326,972,153,300,273);
    }
    for (let i=0; i<39; i++) rect(970+i*8,503,2+(i*i+Number(no))%5,65);
    ctx.translate(1042,408);
    ctx.rotate(-.22);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff5e6e0';
    ctx.strokeStyle = red;
    for (const r of [84,74]) {
      ctx.beginPath(); ctx.arc(0,0,r,0,2*Math.PI); ctx.lineWidth = r===84 ? 6 : 3;
      if (r===84) ctx.fill();
      ctx.stroke();
    }
    label(special ? '通票' : '已读',0,17,'48px '+font,red);
    label(special ? '橘子站长' : '坤舆铁道',0,-31,'22px '+font,red);
    label(serial,0,48,'18px '+mono,red);
    const link = document.createElement('a');
    link.download = 'Kunyu-' + serial + '-' + station + '.png';
    link.href = paper.toDataURL('image/png');
    link.click();
    download.textContent = '再次保存';
  } catch {
    download.textContent = '重试保存';
  } finally {
    download.disabled = false;
  }
}
