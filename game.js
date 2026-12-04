/* 雾港来电 · 值班记录只保存于本机 */
(() => {
  'use strict';
  const media = { poster:'media/game-harbor-poster.jpg', scene:'media/game-harbor-scene.jpg', preview:'media/game-harbor-pv.mp4' };
  const path = ['look','power','signal'];
  const chapters = ['雾中的来船','给谁送电','最后一盏灯'];
  const reports = {
    tide:{name:'潮尺', icon:'tide', text:'红色刻线在水下。今晚退潮早，东航道刚露出暗礁。', short:'东航道水浅'},
    radio:{name:'岸台来讯', icon:'radio', text:'“白鹭”身后还有一条无灯的小艇。电台留两格，才能把航向转告它。', short:'还有一条小艇'},
    light:{name:'灯塔', icon:'light', text:'灯罩沾了盐。你擦亮玻璃，船员辨认灯号的时间变长了。', short:'灯罩已擦亮'}
  };
  const icons = {
    exit:'<path d="M14 5H5v14h9m-3-7h9m-3-3 3 3-3 3"/>', menu:'<path d="M5 7h14M5 12h14M5 17h14"/>', back:'<path d="m14 6-6 6 6 6"/>',
    light:'<path d="m9 19 1-9h4l1 9m-7 0h8m-7-9h6m-5-2V5l2-2 2 2v3m-9-3 2 1m-3 3h3m10-3 2-1m-2 4h3"/>', tide:'<path d="M7 3v13m0-10h3m-3 3h2m-2 3h3M3 17q2-3 5 0t5 0 5 0 3 0m-18 3q2-3 5 0t5 0 5 0 3 0"/>',
    radio:'<path d="m10 18 2-5 2 5m-2-9v5M8 6a7 7 0 0 0 0 10m8-10a7 7 0 0 1 0 10M5 4a10 10 0 0 0 0 14m14-14a10 10 0 0 1 0 14"/>', check:'<path d="m5 12 4 4L19 6"/>', arrow:'<path d="M4 12h15m-5-5 5 5-5 5"/>', lock:'<rect x="6" y="10" width="12" height="10" rx="2"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>'
  };
  const svg = name => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>';
  const clone = value => JSON.parse(JSON.stringify(value));
  function restore(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } }
  function store(key,value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* The session remains playable without durable storage. */ } }
  const blank = () => ({stage:'look',clues:[],lamp:2,route:null,shots:0,outcome:null});
  let ctx=null, generation=0, raf=0, timer=0, started=0, tick=0, cancelLoad=null, onVis=null;
  const action=(name,label,cls='',extra='')=>'<button type="button" class="hg-btn '+cls+'" data-hg="'+name+'" '+extra+'>'+label+'</button>';
  const primary=(name,label)=>action(name,label+svg('arrow'),'hg-primary');
  const kicker=text=>'<p class="hg-kicker">'+text+'</p>';
  const title=text=>'<h2>'+text+'</h2>';
  const description=text=>'<p class="hg-copy">'+text+'</p>';
  function write() { if (!ctx || !ctx.data || ctx.revisit) return; ctx.book.current=clone(ctx.data); store('tm-harbor-play-v2',ctx.book); }
  function chapter(stage) { return path.indexOf(stage); }
  function mark(stage) {
    ctx.data.stage=stage; ctx.clue=null;ctx.message='';
    if (chapter(stage)>=0&&!ctx.revisit) {ctx.book.checkpoints[stage]=clone(ctx.data);}
    write(); render();
  }
  function stopTick() { cancelAnimationFrame(raf); raf=0; }
  function close(){generation++;clearTimeout(timer);stopTick();if(cancelLoad)cancelLoad();cancelLoad=null;if(onVis)document.removeEventListener('visibilitychange',onVis);onVis=null;
    if(ctx){ctx.root.removeEventListener('click',onClick);ctx.root.removeEventListener('keydown',onKey);ctx.root.replaceChildren();ctx.root=null;}ctx=null; }
  function exit(){const cb=ctx.onExit;close();if(cb)cb();}
  function leaveMenu(){ctx.overlay=null;ctx.confirm=null;render();}
  function toolbar(){return '<div class="hg-tools">'+action('exit',svg('exit'),'hg-icon','aria-label="退出影游"')+((ctx.screen==='title'||ctx.screen==='load')?'':action('menu',svg('menu'),'hg-icon','aria-label="影游菜单"'))+'</div>';}
  function loadingView(){return '<div class="hg-foot hg-titlecard">'+kicker('海港引航 · 互动影游')+title('雾港来电')+(ctx.failed?description('港区画面加载失败。请检查网络后再试。')+primary('load','重新加载'):description('正在接入港区…')+'<div class="hg-loading" role="progressbar" aria-label="正在载入场景"></div>')+'</div>';}
  function load(){ctx.screen='load';ctx.failed=false;render();const identity=++generation;const img=new Image();let settled=false;
    function done(ok){if(settled)return;settled=true;clearTimeout(timer);img.onload=img.onerror=null;cancelLoad=null;if(!ctx||identity!==generation)return;if(ok){ctx.screen='title';}else{ctx.failed=true;}render();}
    cancelLoad=()=>{settled=true;img.onload=img.onerror=null;};timer=setTimeout(()=>done(false),18000);img.onload=()=>{if(typeof img.decode==='function')img.decode().then(()=>done(true),()=>done(false));else done(true);};img.onerror=()=>done(false);img.src=media.scene;
  }
  function titleView(){const current=ctx.book.current;const has=!!current;return '<div class="hg-foot hg-titlecard">'+kicker('海港引航 · 互动影游')+'<h1>雾港来电</h1>'+description('雾封住了入海口。接起岸台，让最后一班渡船回家。')+primary(has?'resume':'start',has?'继续游戏':'开始游戏')+'<div class="hg-inline">'+action('chapters','章节列表','hg-link')+action('settings','设置','hg-link')+(has?action('restart','重新开始','hg-link'):'')+'</div></div>';}
  function dots(value){return '<span class="hg-cells" aria-label="'+value+' 格电力">'+[1,2,3].map(i=>'<i class="'+(i<=value?'on':'')+'"></i>').join('')+'</span>';}
  function header(n){return '<div class="hg-chaptertag">'+kicker('雾港来电')+'<span>第'+['一','二','三'][n]+'章</span></div>';}
  function lookView(){const d=ctx.data;const n=d.clues.length;const keys=Object.keys(reports);return header(0)+'<div class="hg-map" aria-label="港区观察点">'+keys.map(k=>{const got=d.clues.includes(k);return action('clue-'+k,'<span class="hg-mark">'+svg(got?'check':reports[k].icon)+'</span><b>'+reports[k].name+'</b>','hg-pin hg-'+k+(got?' got':''),'aria-label="查看'+reports[k].name+'"');}).join('')+'</div><div class="hg-foot">'+kicker('已调查 '+n+' / 3')+title(ctx.clue?reports[ctx.clue].name:'雾中的来船')+description(ctx.clue?reports[ctx.clue].text:'一艘渡船正靠近港口。点画面里的标记，找出它需要什么。')+(n?primary('to-power','接通配电台'):'')+'</div>';}
  function powerRow(key,idx,label,count){return '<div class="hg-powerrow">'+svg(key)+'<span>'+label+'</span>'+dots(count)+'<div class="hg-stepper">'+action('lamp-'+(idx?'up':'down'),'−','','aria-label="减少'+label+'电力" '+(count===0?'disabled':''))+action('lamp-'+(idx?'down':'up'),'+','','aria-label="增加'+label+'电力" '+(count===3?'disabled':''))+'</div></div>';}
  function powerView(){let d=ctx.data,l=d.lamp;return header(1)+'<div class="hg-foot hg-work">'+title('给谁送电')+description('备用电池只剩三格。灯越亮，船越容易看清信号。电台越强，声音传得越远。')+'<div class="hg-power">'+powerRow('light',0,'塔灯',l)+powerRow('radio',1,'电台',3-l)+'</div><p class="hg-feedback" aria-live="polite">'+(l===3?'岸台已断电，只有塔灯能传信。':l===0?'塔灯已经熄灭，船只能听岸台。':(l===1?'弱灯照岸，岸台能覆盖外港。':'塔灯明亮，岸台能呼叫近船。'))+'</p>'+primary('to-signal','确认供电')+'</div>';}
  function band(){let d=ctx.data;return Math.min(.49,.18+d.lamp*.055+(d.clues.includes('light')?.08:0));}
  function signalView(){const d=ctx.data;const limit=band();const west=d.route==='west',east=d.route==='east';const summary=d.clues.includes('tide')?'潮尺记录显示，东航道已经退潮露礁。':'岸台等你指明一条航道。';return header(2)+'<div class="hg-foot hg-work">'+title('最后一盏灯')+description(summary)+'<div class="hg-routes" aria-label="选择航道">'+action('route-west',(west?'✓ ':'')+'西航道',west?'selected':'','aria-pressed="'+west+'"')+action('route-east',(east?'✓ ':'')+'东航道',east?'selected':'','aria-pressed="'+east+'"')+'</div><div class="hg-gauge" aria-label="发信时机"><div class="hg-target" style="left:'+(54-limit*50)+'%;width:'+(limit*100)+'%"></div><i class="hg-needle"></i></div><p class="hg-feedback">'+(d.route?(d.shots?'再试一次。':'')+'指针进入亮区时，按下发信。':'先选择要引导渡船驶入的航道。')+'</p>'+action('send','发送引航信号'+svg('radio'),'hg-primary',''+(d.route?'':'disabled'))+'</div>';}
  const endings={both:['双船归港','渡船收到西航道的指引。岸台把消息转给后方的小艇，两盏船灯一同靠岸。'],ferry:['靠岸的白鹭','渡船跟着你的信号驶入西航道，船上的乘客回到了岸边。'],reef:['停在浅滩','你把渡船引向东航道。退潮露出的暗礁挡住了船头，它只得停船等潮。'],lost:['雾中失联','两次信号都被雾吞没。船长在防波堤外抛了锚，等待天亮。']};
  function endView(){let d=ctx.data;let good=d.outcome==='both'||d.outcome==='ferry';let e=endings[d.outcome]||endings.lost;return '<div class="hg-foot hg-titlecard">'+kicker(good?'引航完成':'引航中断')+title(e[0])+description(e[1])+'<div class="hg-result-line">塔灯 '+d.lamp+' 格　·　电台 '+(3-d.lamp)+' 格</div>'+primary('retry',good?'重访发信时刻':'回到发信前')+'<div class="hg-inline">'+action('repower','重新配电','hg-link')+action('title','返回开场','hg-link')+'</div></div>';}
  function buttonRow(name,label,detail,disabled=false){return action(name,'<span><strong>'+label+'</strong>'+(detail?'<small>'+detail+'</small>':'')+'</span>'+svg(disabled?'lock':'arrow'),'hg-listrow',disabled?'disabled':'');}
  function overlayContent(){let html='';switch(ctx.overlay){case 'menu':html=title('值班手册')+buttonRow('close','继续值班',ctx.revisit?'章节回访':'进度已保存在本机')+buttonRow('chapters','章节列表','')+buttonRow('settings','设置','')+buttonRow('title','返回开场','');break;
    case 'settings':{const s=ctx.settings;const option=(key,label,vals,labels)=>'<div class="hg-set"><strong>'+label+'</strong><div class="hg-segment">'+vals.map((v,i)=>action('set-'+key+'-'+v,labels[i],s[key]===v?'selected':'','aria-pressed="'+(s[key]===v)+'"')).join('')+'</div></div>';html=title('影游设置')+option('haptic','触感',[0,1],['关','开'])+option('large','操作文字',[0,1],['标准','大字'])+option('slow','信号指针',[0,1],['标准','慢速'])+'<p class="hg-note">画质固定。竖屏和横屏都能操作。</p>';break;}
    case 'chapters':html=title('章节列表')+description('回访已解锁章节。开场的「继续游戏」仍会读取原存档。')+path.map((p,i)=>{const unlocked=!!ctx.book.checkpoints[p];return buttonRow('visit-'+p,'第'+['一','二','三'][i]+'章　'+(unlocked?chapters[i]:'未探索'),unlocked?'回访此章':'',!unlocked);}).join('');break;
    case 'confirm':html=title('重新开始值班？')+description('确认后将替换这次值班的进度和章节记录。')+primary('confirm-start','确认重开')+action('close','保留当前存档','hg-secondary');break;}
    return '<div class="hg-modalback"><div role="dialog" aria-modal="true" class="hg-modal">'+action('close',svg('back')+'返回','hg-back')+html+'</div></div>';
  }
  function view(){if(ctx.screen==='load')return loadingView();if(ctx.screen==='title')return titleView();const f={look:lookView,power:powerView,signal:signalView,end:endView};return f[ctx.data.stage]();}
  function render(){if(!ctx)return;stopTick();let {root,data,screen,overlay}=ctx;const game=screen==='play',stage=game?data.stage:screen;const vessel=game&&data.stage==='end'&&(data.outcome==='both'||data.outcome==='ferry');
    root.innerHTML='<section class="hg '+(ctx.settings.large?'hg-large':'')+'" data-phase="'+stage+'" aria-label="雾港来电影游"><div class="hg-scenery"></div><div class="hg-beam" style="--glow:'+(game?(data.lamp/3).toFixed(2):.85)+'"></div><div class="hg-boat '+(vessel?'arrived':'')+'"></div><div class="hg-vignette"></div>'+toolbar()+(ctx.revisit&&game?'<p class="hg-visit">章节回访</p>':'')+view()+(overlay?overlayContent():'')+'</section>';
    if(game&&stage==='signal'&&!overlay&&!document.hidden){started=performance.now();animate(started);}if(overlay){root.querySelector('.hg-back')?.focus({preventScroll:true});}}
  function animate(now){if(!ctx)return;const needle=ctx.root.querySelector('.hg-needle');if(!needle)return;const speed=ctx.settings.slow?3600:2350;let p=(now-started)/speed%1;tick=1-Math.abs(p*2-1);needle.style.left=(tick*100).toFixed(2)+'%';raf=requestAnimationFrame(animate);}
  function newGame(){ctx.revisit=false;ctx.data=blank();ctx.book={current:null,checkpoints:{}};ctx.screen='play';ctx.overlay=null;mark('look');}
  function recover(stage){let cp=ctx.book.checkpoints[stage];if(!cp)return;ctx.data=clone(cp);ctx.data.shots=0;ctx.revisit=false;ctx.screen='play';ctx.overlay=null;mark(stage);}
  function buzz(ms=18){if(ctx.settings.haptic){try{navigator.vibrate?.(ms);}catch{}}}
  function send(){const d=ctx.data;if(!d.route)return;let contact=Math.abs(tick-.54)<=band()/2;d.shots++;buzz(contact?24:[40,55,40]);
    if (!contact&&d.shots<2){write();render();return;}d.outcome=!contact?'lost':d.route==='east'?'reef':(3-d.lamp>=2&&d.clues.includes('radio')?'both':'ferry');mark('end');}
  function onClick(ev){let b=ev.target.closest('[data-hg]');if(!b||b.disabled||!ctx)return;const key=b.dataset.hg;if(key==='exit'){exit();return;}if(key==='load'){load();return;}if(key==='close'){leaveMenu();return;}
    if(['menu','chapters','settings','restart'].includes(key)){ctx.overlay=key==='restart'?'confirm':key;render();return;}if(key==='title'){ctx.overlay=null;ctx.revisit=false;ctx.screen='title';render();return;}
    if(key.startsWith('set-')){let [,pref,num]=key.split('-');ctx.settings[pref]=Number(num);store('tm-harbor-settings-v2',ctx.settings);contextBuzz(pref);render();return;}
    if(key==='start'||key==='confirm-start'){newGame();return;}if(key==='resume'){ctx.data=clone(ctx.book.current);ctx.revisit=false;ctx.screen='play';ctx.clue=null;render();return;}
    if(key.startsWith('visit-')){const cp=ctx.book.checkpoints[key.slice(6)];if(!cp)return;ctx.data=clone(cp);ctx.revisit=true;ctx.overlay=null;ctx.screen='play';ctx.clue=null;render();return;}
    if(!ctx.data)return;const d=ctx.data;
    if(key.startsWith('clue-')){const id=key.slice(5);if(!reports[id])return;ctx.clue=id;if(!d.clues.includes(id))d.clues.push(id);buzz();write();render();return;}
    if(key==='to-power'&&d.clues.length){mark('power');return;}if(key==='lamp-up'||key==='lamp-down'){d.lamp=Math.max(0,Math.min(3,d.lamp+(key==='lamp-up'?1:-1)));buzz();write();render();return;}
    if(key==='to-signal'){d.route=null;d.shots=0;mark('signal');return;}if(key.startsWith('route-')){d.route=key.slice(6);write();render();return;}if(key==='send'){send();return;}
    if(key==='retry'||key==='repower'){if(ctx.revisit){ctx.data.shots=0;ctx.data.route=null;ctx.data.outcome=null;mark(key==='retry'?'signal':'power');}else recover(key==='retry'?'signal':'power');}}
  function contextBuzz(pref){if(pref==='haptic')buzz();}
  function onKey(ev){if(ev.key!=='Escape'||!ctx)return;ev.stopPropagation();if(ctx.overlay){leaveMenu();}else if(ctx.screen==='play'){ctx.overlay='menu';render();}else exit();}
  function open(root,opts={}){close();if(!root)throw new Error('Game.open requires a container');let book=restore('tm-harbor-play-v2',{current:null,checkpoints:{}});if(!book||typeof book!=='object'||!book.checkpoints||book.current&&!['look','power','signal','end'].includes(book.current.stage))book={current:null,checkpoints:{}};
    ctx={root,onExit:opts.onExit,screen:'load',overlay:null,data:null,book,revisit:false,clue:null,settings:{haptic:1,large:0,slow:0,...restore('tm-harbor-settings-v2',{})}};root.addEventListener('click',onClick);root.addEventListener('keydown',onKey);onVis=()=>{if(document.hidden){stopTick();}else if(ctx?.data?.stage==='signal'&&!ctx.overlay&&ctx.screen==='play')render();};document.addEventListener('visibilitychange',onVis);load();}
  window.Game=Object.freeze({open,leave:close,media:Object.freeze(media)});
})();