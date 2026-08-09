# Canonical Content Timeline

本文件是后续叙事内容的阶段时间线与人物身份基准。所有场景、事件和结算文案都必须遵守下表。

| Stage | Career meaning | Duration | Narrative focus |
|---|---|---|---|
| undergrad | 本科前三年 | 12 quarters | 入组、基础训练、方向选择 |
| graduate | 本科第四年 | 4 quarters | 毕业设计、升学或退出 |
| master | 硕士 | 8–12 quarters | 独立子课题、首次正式投稿 |
| phd | 博士 | 20–28 quarters | 原创课题、合作竞争、毕业压力 |
| postdoc | 博士后 | 4–8 quarters | 独立方向、基金和教职选择 |
| lecturer | 讲师 | 8–12 quarters | 教学科研冲突、非升即走 |
| associate | 副教授 | 12–20 quarters | 团队、基金、正高评审 |
| professor | 教授/PI | 16–40 quarters | 学术传承、伦理、最终影响 |

## Runtime Stage Contract

实际阶段常量依次为 `undergrad → graduate → master → phd → postdoc → lecturer → associate → professor`。每季度 4 个行动点；最低/最长季度与成果要求分别是 `12/12/1`、`4/4/1`、`8/12/1`、`20/28/2`、`4/8/2`、`8/12/1`、`12/20/2`、`16/40/1`。只有当前阶段论文计入晋升成果，职业累计论文与突破论文计数仅供最终结局使用。

成果行动链固定为 `experiment → data → paper → submit → publish`，对应玩家行动为实验、分析、写作、投稿、投稿；最后一次投稿完成审稿，接受后立即发表。季度调度优先播放 `{stage}_q_{quarter}` 里程碑，没有里程碑时才使用通用组会，且通用组会最多连续出现两次。

## Timeline Boundaries

- `undergrad` 的结算表示本科前三年结束、毕业年开始，不表示本科毕业。
- `graduate` 是本科第四年；该阶段结算才表示本科毕业。
- `phd` 最早在第 20 季度正常结算，对应五年；未达标时在第 28 季度强制结算，对应七年。

## Character Bible

| ID | Identity | Canonical usage |
|---|---|---|
| `mentor` | 陈教授 | 玩家的导师；不得写作“林教授” |
| `senior` | 林师姐 | 课题组师姐 |
| `dean` | 王院长 | 学院院长 |
| `colleague` | 老赵 | 同事；称玩家为“老周” |
| `student` | 小韩 | 玩家指导的研究生 |

老赵对玩家的称呼“老周”确立玩家姓周，后续文案应保持一致。

## Event Scope Contract

| Event context | Allowed stages |
|---|---|
| course clash | undergrad, graduate, master |
| device grabbed | undergrad, graduate, master, phd |
| data scooped | master, phd, postdoc |
| author stolen / mentor guide | undergrad, graduate, master, phd |
| funding cut | master, phd, postdoc, lecturer, associate, professor |
| mate leave | undergrad, graduate, master, phd |
| dinner | undergrad, graduate, master, phd, postdoc |
| group rivalry | master, phd, postdoc |
| conference | master, phd, postdoc, lecturer, associate |
| postdoc report / lecturer student / associate fund / professor whistle | only its named stage |

## Persistent Routes and Final Endings

`route_integrity`、`route_collaboration`、`route_mentorship`、`route_balance` 是缺省为零的整数累计轴，分别代表诚信、合作、培养与平衡。它们由选择的 `flagDeltas` 累加，并在后续里程碑和终局读取。

教授阶段只保留五个最终结局，按优先级判定：`end_nobel`（2 篇突破论文、声望 ≥90、诚信 ≥3）、`end_academician`（声望 ≥85、人脉 ≥60、培养 ≥2）、`end_broker`（人脉 ≥85、诚信 ≤0）、`end_layflat`（心态 ≥70、平衡 ≥3、声望 <85）和兜底 `end_tower`。更早的就业、转行与退学均是无下一阶段的终止型小结局。
