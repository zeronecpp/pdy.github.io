// One topic per line. Keep the English words and meanings distinct within a topic.
// A third field gives the context for sentence questions. "_" marks the missing word.
const WORD_BANKS = {
  primary: `
apple/苹果/I eat an _ every day. banana/香蕉/The monkey likes this yellow _. orange/橙子 grape/葡萄 pear/梨 peach/桃子 watermelon/西瓜 strawberry/草莓 lemon/柠檬 mango/芒果
bread/面包 rice/米饭 noodles/面条 egg/鸡蛋/I can see an _ in the nest. fish/鱼肉 chicken/鸡肉 cake/蛋糕/We have a birthday _ with candles. soup/汤 sandwich/三明治 potato/土豆 tomato/西红柿 carrot/胡萝卜
milk/牛奶/Cows give us _. water/水 tea/茶 juice/果汁 coffee/咖啡 breakfast/早餐/I have _ at seven in the morning. lunch/午餐 dinner/晚餐
cat/猫 dog/狗/The _ is barking. rabbit/兔子 monkey/猴子 tiger/老虎 bear/熊 panda/熊猫/The black and white _ loves bamboo. elephant/大象/An _ has a long nose. lion/狮子 giraffe/长颈鹿/The _ has a very long neck. zebra/斑马
bird/鸟 duck/鸭子 horse/马 cow/奶牛 pig/猪 sheep/绵羊 hen/母鸡 frog/青蛙 mouse/老鼠 snake/蛇 bee/蜜蜂/A _ makes honey. butterfly/蝴蝶
head/头 face/脸 hair/头发 eye/眼睛 ear/耳朵 nose/鼻子/I smell flowers with my _. mouth/嘴 tooth/牙齿 neck/脖子 arm/手臂 hand/手 leg/腿 foot/脚
red/红色的 yellow/黄色的 blue/蓝色的/The sky is _ on a clear day. green/绿色的 pink/粉色的 black/黑色的 white/白色的/Fresh snow is _. brown/棕色的 purple/紫色的
sunny/晴朗的 cloudy/多云的 rainy/下雨的 windy/多风的 snowy/下雪的 hot/炎热的 cold/寒冷的 warm/温暖的 cool/凉爽的
teacher/老师 student/学生 friend/朋友 doctor/医生/The _ helps sick people get well. nurse/护士 farmer/农民 driver/司机/The bus _ stops at the school. worker/工人 cook/厨师 singer/歌手
father/父亲 mother/母亲 brother/兄弟 sister/姐妹 grandfather/祖父 grandmother/祖母 baby/婴儿 family/家庭 cousin/堂表兄弟姐妹 uncle/叔叔 aunt/阿姨
book/书 pen/钢笔 pencil/铅笔 bag/包 ruler/尺子/Use a _ to draw a straight line. eraser/橡皮/I use an _ to rub out a pencil mark. desk/书桌 chair/椅子 map/地图 blackboard/黑板 picture/图片
school/学校 library/图书馆/I borrow books from the _. park/公园 hospital/医院 zoo/动物园 farm/农场 shop/商店 supermarket/超市 classroom/教室 playground/操场 cinema/电影院/We watch a film at the _.
house/房子 kitchen/厨房/We cook in the _. bedroom/卧室 bathroom/浴室 garden/花园 door/门 window/窗户 floor/地板 wall/墙 bed/床 table/桌子
sun/太阳/The _ rises in the east. moon/月亮 star/星星 sky/天空 cloud/云 rain/雨 snow/雪 wind/风 rainbow/彩虹/I see a colorful _ after the rain.
tree/树 flower/花 grass/草 leaf/树叶 river/河流 lake/湖泊 sea/大海 mountain/山 forest/森林/There are many trees in the _. beach/海滩
morning/早晨 afternoon/下午 evening/傍晚 night/夜晚 today/今天 tomorrow/明天 yesterday/昨天 week/星期/There are seven days in a _. month/月 year/年/There are twelve months in a _.
spring/春天 summer/夏天 autumn/秋天 winter/冬天/We make snowmen in _. season/季节 holiday/假期 birthday/生日 weekend/周末
shirt/衬衫 skirt/短裙 dress/连衣裙 coat/外套 shoes/鞋子 hat/帽子 socks/袜子/I wear _ on my feet under my shoes. trousers/长裤 sweater/毛衣 scarf/围巾
bus/公共汽车 car/小汽车 bike/自行车/I ride my _ to school. train/火车 plane/飞机 boat/小船 ship/轮船 taxi/出租车
big/大的 small/小的 tall/高的 short/短的 long/长的 old/年老的 young/年轻的 new/新的 clean/干净的 dirty/脏的
happy/开心的 sad/伤心的 angry/生气的 tired/疲倦的 hungry/饥饿的/I am _ and want to eat. thirsty/口渴的/I am _ and need a drink. afraid/害怕的 busy/忙碌的 kind/友善的 funny/滑稽的
run/跑 walk/走 jump/跳 swim/游泳/Ducks can _ in the water. fly/飞 sing/唱歌/Can you _ a song? dance/跳舞 draw/画画 read/阅读 write/写
eat/吃 drink/喝/Please _ some water. sleep/睡觉 wash/洗/I _ my hands with soap. open/打开 close/关上 help/帮助 listen/听 look/看 play/玩
buy/买 sell/卖 go/去 come/来 give/给 take/拿走 find/找到 make/制作 love/喜爱 learn/学习 teach/教
ball/球 football/足球 basketball/篮球 kite/风筝/We fly a _ in the park. toy/玩具 doll/玩偶 game/游戏 music/音乐 song/歌曲 story/故事
`,
  junior: `
achieve/实现/Work hard to _ your dream. improve/提高 practice/练习/We _ speaking English every day. review/复习 explain/解释/Can you _ the meaning of this word? understand/理解 remember/记得 forget/忘记 discuss/讨论 prepare/准备
subject/科目 science/科学 history/历史/We study the past in _ class. geography/地理/We learn about countries and maps in _. physics/物理 chemistry/化学 biology/生物学 math/数学/We learn about numbers in _. art/美术
dictionary/词典/Look up the word in a _. grammar/语法 sentence/句子 language/语言 pronunciation/发音 vocabulary/词汇 spelling/拼写 passage/文章段落 example/例子 meaning/含义
exam/考试 score/分数 knowledge/知识 education/教育 college/学院 university/大学 lesson/课 homework/家庭作业 project/项目 mistake/错误/I made a _ in my answer.
environment/环境 pollution/污染/Too many cars cause air _. energy/能源 nature/大自然 planet/行星/Earth is a _ in the solar system. earth/地球 ocean/海洋 desert/沙漠 island/岛屿/An _ has water all around it. space/太空
weather/天气 climate/气候 temperature/温度/We use a thermometer to measure _. storm/暴风雨 thunder/雷声 lightning/闪电 earthquake/地震 flood/洪水 sunshine/阳光 fog/雾
protect/保护/Helmets _ our heads from injury. recycle/回收利用 waste/浪费 save/节省 reduce/减少 collect/收集 produce/生产 develop/发展 grow/生长 disappear/消失
travel/旅行 journey/旅程 tourist/游客 passenger/乘客 airport/机场/Our plane landed at the _. ticket/票 passport/护照/Show your _ at the border. station/车站 traffic/交通 direction/方向
museum/博物馆 hotel/旅馆 restaurant/餐馆 factory/工厂 village/村庄 capital/首都/Beijing is the _ of China. country/国家 building/建筑物 bridge/桥梁/The _ goes across the river. square/广场
health/健康 medicine/药/Take this _ twice a day. illness/疾病 fever/发烧 headache/头痛 cough/咳嗽 accident/事故 danger/危险 exercise/锻炼 habit/习惯
healthy/健康的 important/重要的 necessary/必要的 possible/可能的 impossible/不可能的 safe/安全的 dangerous/危险的/It is _ to play in heavy traffic. useful/有用的 special/特别的 common/常见的
friendly/友好的 polite/有礼貌的 honest/诚实的/An _ person tells the truth. brave/勇敢的 patient/有耐心的 careful/仔细的 careless/粗心的 clever/聪明的 lazy/懒惰的 strict/严格的
excited/兴奋的 bored/感到无聊的 nervous/紧张的 worried/担心的 surprised/惊讶的 proud/自豪的/We are _ of our winning team. lonely/孤独的 comfortable/舒适的 confident/自信的 upset/沮丧的
successful/成功的 popular/受欢迎的 famous/著名的 different/不同的 similar/相似的/Your coat is _ to mine. traditional/传统的 modern/现代的 expensive/昂贵的 cheap/便宜的 convenient/方便的
beautiful/美丽的 wonderful/精彩的 delicious/美味的/This soup tastes _! strange/奇怪的 terrible/糟糕的 difficult/困难的 easy/容易的 excellent/优秀的 bright/明亮的 quiet/安静的
advice/建议 information/信息 news/新闻 message/口信/Can I leave a _ for Tom? reason/原因 result/结果 decision/决定 choice/选择 problem/问题 solution/解决方案/We need a _ to this problem.
success/成功 experience/经验 chance/机会 challenge/挑战 progress/进步/She is making great _ in English. dream/梦想 goal/目标 effort/努力 plan/计划 future/未来
invite/邀请/I want to _ my friends to my party. accept/接受 refuse/拒绝 agree/同意/I _ with your idea. promise/承诺 encourage/鼓励 suggest/建议 introduce/介绍/Let me _ myself. My name is Sam. communicate/交流 share/分享
believe/相信 imagine/想象 consider/考虑 decide/决定 choose/选择 expect/预料 realize/意识到 notice/注意到 discover/发现 wonder/想知道/I _ why the sky is blue.
borrow/借入/May I _ your pen for a minute? lend/借出/Can you _ me your pen? return/归还 receive/收到 send/发送 pay/支付 spend/花费 cost/需花费（价钱） order/点餐 afford/负担得起
arrive/到达 leave/离开 follow/跟随 cross/穿过/Look both ways before you _ the street. reach/够到 carry/搬运 bring/带来 move/移动 climb/攀登 ride/骑
competition/比赛 festival/节日 celebration/庆祝活动 culture/文化 tradition/传统 custom/习俗 concert/音乐会 audience/观众 performance/表演 prize/奖品/She won first _ in the race.
invention/发明 instrument/仪器 technology/技术 computer/电脑 keyboard/键盘/Type your name on the _. screen/屏幕 website/网站 camera/照相机 robot/机器人 machine/机器
always/总是 usually/通常 often/经常 sometimes/有时 seldom/很少 never/从不 already/已经 still/仍然 suddenly/突然 finally/最后
although/虽然 because/因为/I stayed home _ I was ill. unless/除非/You cannot enter _ you have a ticket. if/如果 before/在……之前 after/在……之后 until/直到……为止 while/当……的时候 whether/是否
`
};

for (const key of Object.keys(WORD_BANKS)) {
  WORD_BANKS[key] = WORD_BANKS[key].trim().split('\n').map(line =>
    line.split(/ (?=[a-z]+\/)/).map(item => {
      const [en, zh, sentence] = item.split('/');
      return {en, zh, sentence};
    })
  );
}

// Shared with the Node.js service.
if (typeof module !== "undefined") module.exports = WORD_BANKS;
