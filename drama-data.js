(() => {
  function story(title, rows) {
    const nodes = {}, children = {}, order = [], endings = [];
    for (const [id,parent,ch,label,cg,first,last,edge,question,tag] of rows) {
      const parents = [].concat(parent || []);
      const lines = [first,last].map((line,i) => {const [who,text]=line.split('|');return {who,text,at:i*3.4};});
      const n={id,parent:parents[0],parents,ch,col:ch,title:label,label,cg,lines,dur:6.8,scenes:[{k:'platform'}],edge,memo:edge,ask:question?{q:question}:null,end:!!tag,tag};
      nodes[id]=n;order.push(id);for(const p of parents)(children[p] ||= []).push(id);if(tag)endings.push(id);
    }
    const chapters=['序章','第一章','第二章','终章'];
    return {title,nodes,children,order,chapters,endings,chap:id=>chapters[nodes[id].ch],lineIdx:(id,t)=>+(t>=3.4)};
  }
  const woods1=story('林间来信',[
    ['open',null,0,'雨夜来信',8,'|雨声停了。信箱里多了一封信。','阿禾|这是妈妈的字。她说，天亮以前别离开。','','你先去哪里？'],
    ['porch','open',1,'檐下',8,'|门槛下压着半张旧地图。','阿禾|河边有盏灯，地图上画的就是它。','查看屋檐'],
    ['trail','open',1,'林中脚印',10,'|湿泥里有一大一小两串脚印。','阿禾|她带着孩子走向了河边。','循着脚印'],
    ['river',['porch','trail'],2,'河边的灯',1,'摆渡人|灯快灭了。你还要过河吗？','|对岸也闪了两下。那是小时候约好的暗号。','','你想怎么回应？'],
    ['answer','river',3,'灯火回信',8,'|阿禾举起手电，回了两下。','母亲|我看见了。就在岸边等我。','用灯光回信','','团圆'],
    ['cross','river',3,'迷雾',1,'|船缓缓离岸，雾盖住了灯光。','|阿禾折回时，岸边只剩一盏熄灭的灯。','独自渡河','','遗憾']]);
  const woods2=story('林间来信',[
    ['open',null,0,'没寄出的信',7,'|天亮后，阿禾来到旧邮局。','邮差|你妈妈留下两样东西，只能先带走一样。','','你要带走什么？'],
    ['stamp','open',1,'邮戳',7,'|信封上的鹿角邮戳来自山顶。','邮差|那间哨所早就撤掉了。','带走旧信封'],
    ['lantern','open',1,'旧灯',10,'|灯筒里蜷着一张合照。','阿禾|后面那棵树，我小时候见过。','带走旧灯'],
    ['ridge',['stamp','lantern'],2,'山顶哨所',8,'|山顶的老树下，埋着一只铁盒。','母亲|有一天你会回来，决定它的去处。','','最后这封信，要给谁？'],
    ['read','ridge',3,'回音',8,'|阿禾读完信，第一次听懂了她的告别。','阿禾|等到春天，我还会回来。','当面读出来','','释怀'],
    ['keep','ridge',3,'下一封',7,'|她把信留下，也在盒子里添了一封。','阿禾|留给下一个找来的孩子。','留给下一位访客','','传承']]);
  const metro2=story('末班地铁',[
    ['open',null,0,'失物招领',9,'|天亮了。失物招领处的电话响了。','女孩|姐姐，能帮我找回那张车票吗？','','从哪里开始找？'],
    ['office','open',1,'值班室',5,'|登记簿上最后一行，是女孩的名字。','林夏|她落下的东西，还在这座车站。','查值班记录'],
    ['platform','open',1,'末班站台',9,'|扫地的老人从长椅下取出一只发卡。','老人|昨晚末班车上，那孩子一直在找它。','回到站台'],
    ['box',['platform','office'],2,'储物柜',6,'|女孩的储物柜开了。里面只有两张车票。','女孩|一张回家，一张可以回到昨天。','','你递给她哪张？'],
    ['home','box',3,'晨班车',9,'|车厢穿出隧道，窗上落满朝阳。','女孩|这一次，终点有人等我。','递出回家的票','','归途'],
    ['night','box',3,'昨日站台',10,'|站牌上的时钟倒退了一格。','广播|本次列车开往，无名站。','递出昨天的票','','循环']]);
  window.DramaStories={metro:[window.Story,metro2],woods:[woods1,woods2]};
})();
