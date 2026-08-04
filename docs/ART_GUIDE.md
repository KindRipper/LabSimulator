# 《象牙塔:生存手记》AI 插图制作指南

游戏会从 `public/assets/images/` 读取图片,**缺失时自动回退到占位色块**,因此可以按需分批生成、随时放入。

```
public/assets/images/
├─ backgrounds/  背景图(1920×1080,16:9)
├─ characters/   角色立绘(竖版半身像,建议 900×1400,2:3)
└─ cg/           剧情 CG(16:9,可选)
```

文件命名规则(与游戏数据严格对应,不要改):

| 目录 | 文件名 | 用途 |
|---|---|---|
| backgrounds | `title.png` | 标题页背景 |
| backgrounds | `campus_gate.png` | 校门口(开场) |
| backgrounds | `campus_path.png` | 校园林荫道(剧情/事件) |
| backgrounds | `lab_room.png` | 实验室(回合界面/大部分场景) |
| backgrounds | `night_campus.png` | 夜晚校园(结算/结局) |
| characters | `mentor.png` | 陈教授立绘 |
| characters | `senior.png` | 林师姐立绘 |
| characters | `dean.png` | 王院长立绘 |
| characters | `colleague.png` | 老赵立绘 |
| characters | `student.png` | 小韩立绘 |
| cg | `*.png` | 任意名称,在剧情数据的 `line.cg` 字段引用 |

## 统一风格(所有图共用)

日式动画视觉小说风,新海诚式的光影与空气感,色彩柔和偏冷(实验室蓝、黄昏金),无文字、无水印、无 UI。

## 背景提示词模板

> 结构:`场景描述 + 风格 + 光线 + 参数`,下面的描述段可直接替换。

### 1. title.png — 标题页(夜晚校门)
```
A grand university gate at night, warm lights glowing from a tower-shaped library building behind it, starry sky, campus trees silhouettes, Japanese anime background art style, Makoto Shinkai inspired lighting, deep blue and gold color palette, atmospheric, no people, no text, highly detailed, --ar 16:9 --niji 6
```

### 2. campus_gate.png — 校门(白昼)
```
A Chinese university main gate in early autumn, freshmen carrying luggage walking through, golden ginkgo trees, clear blue sky with soft clouds, Japanese anime background art style, Makoto Shinkai style light, bright and hopeful atmosphere, no text, --ar 16:9 --niji 6
```

### 3. campus_path.png — 林荫道
```
A tree-lined campus path in late afternoon, sunlight filtering through plane trees, students walking with books, a few bicycles parked, Japanese anime background art style, warm golden hour lighting, nostalgic atmosphere, no text, --ar 16:9 --niji 6
```

### 4. lab_room.png — 实验室
```
A chemistry laboratory interior, white lab benches with beakers and microscopes, fume hood glowing softly, blue-toned fluorescent light mixed with warm evening sunlight through windows, a whiteboard with chemical formulas, Japanese anime background art style, detailed, no people, no text, --ar 16:9 --niji 6
```

### 5. night_campus.png — 夜晚校园
```
A campus at night, one laboratory building with warm glowing windows, quiet square with street lamps, deep blue night sky with stars, subtle moon, Japanese anime background art style, Makoto Shinkai night lighting, calm contemplative mood, no text, --ar 16:9 --niji 6
```

## 角色立绘提示词模板

> 立绘要求:半身像(腰部以上),全身纯色/透明背景,面向镜头,正面站姿,独立单人。SD 生成透明背景麻烦,可以先白底生成再抠图,或用抠图工具(remove.bg 等)。
> **角色一致性**:每次生成用相同特征描述 + 固定 `--seed`(Midjourney 用 --seed 12345 保持同角色),或先做角色参考图。

### 通用负面词(negative prompt,SD 用)
```
bad anatomy, extra fingers, deformed hands, text, watermark, logo, blurry, low quality, cropped, multiple people
```

### mentor.png — 陈教授(50+ 男性导师)
```
Anime style portrait of a Chinese male professor in his mid 50s, short gray-flecked hair, round glasses, gentle but strict expression, wearing a white dress shirt with rolled sleeves and a lab coat over shoulders, upper body, facing camera, clean flat background, soft studio lighting, detailed anime character art, no text, --ar 2:3 --niji 6 --seed 1101
```

### senior.png — 林师姐(28 岁女博士生)
```
Anime style portrait of a Chinese female PhD student around 28, high ponytail, sharp intelligent eyes, confident slight smile, wearing a white lab coat over a casual top, holding a notebook, upper body, facing camera, clean flat background, soft lighting, detailed anime character art, no text, --ar 2:3 --niji 6 --seed 1102
```

### dean.png — 王院长(60 岁院长)
```
Anime style portrait of a Chinese university dean in his early 60s, white hair combed back, dignified calm expression, wearing a dark suit with tie, upper body, facing camera, clean flat background, soft lighting, detailed anime character art, no text, --ar 2:3 --niji 6 --seed 1103
```

### colleague.png — 老赵(中年同事)
```
Anime style portrait of a Chinese male colleague in his mid 40s, slightly overweight, short neat hair, friendly tired smile, wearing a casual zip-up jacket over a polo shirt, upper body, facing camera, clean flat background, soft lighting, detailed anime character art, no text, --ar 2:3 --niji 6 --seed 1104
```

### student.png — 小韩(年轻研究生)
```
Anime style portrait of a Chinese male graduate student around 24, youthful earnest expression, messy black hair, wearing a hoodie and backpack strap, upper body, facing camera, clean flat background, soft lighting, detailed anime character art, no text, --ar 2:3 --niji 6 --seed 1105
```

## CG 提示词(可选,建议 2 张)

### cg_graduation.png — 毕业抛帽(本科结算)
```
A graduate in black gown throwing his cap into the air in front of the university gate at dusk, classmates cheering in soft focus, golden sky with warm light, anime style illustration, emotional celebratory mood, no text, --ar 16:9 --niji 6
```

### cg_final.png — 学院庆灯光(终局)
```
A grand academic celebration banquet hall, elderly professor standing at the podium under warm spotlights, audience clapping, confetti, anime style illustration, moving dignified atmosphere, no text, --ar 16:9 --niji 6
```

## 工具建议

| 工具 | 用途 | 说明 |
|---|---|---|
| Midjourney | 首选 | 加 `--niji 6`(动漫风);`--ar` 控制比例;`--seed` 保持角色一致 |
| Stable Diffusion / SDXL | 备选 | 用动漫 checkpoint;立绘可加 ControlNet openpose 保证站姿 |
| remove.bg / Photoshop | 抠图 | 立绘需要透明背景 PNG |
| 在线放大工具 | 放大 | 必要时放大到 1080p 以上 |

## 放置与验证

1. 生成图片后放入对应目录,文件名与上表一致
2. 运行 `npm run dev`,进入游戏对应场景即可看到效果
3. 图片缺失不影响游戏(自动回退占位色块),可分批补图
