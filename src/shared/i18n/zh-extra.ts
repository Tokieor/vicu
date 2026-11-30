/**
 * 3.0 里以英文原文直接写在代码常量中的界面文字（`PRO_WEEKLY_STEP_TITLES`、`WEEKLY_STEP_TITLES`、
 * `READINESS_LABELS`、回顾状态标签……）。它们不在 `locales/en.json` 里，所以 `locales/zh.json`
 * 覆盖不到；渲染时用 `tLegacy` 查这张表。
 *
 * 和 `./zh` 一样以英文原文为 key，同样由 `addLegacyCatalog` 并进中文 bundle；
 * 但本文件是手写的（`./zh` 由 `scripts/gen-i18n-zh.py` 生成），新增词条请加在这里。
 * 占位符沿用 `{0}` `{1}` 的位置写法，与 `tLegacy` 一致。
 */
export const ZH_EXTRA: Record<string, string> = {
  // guided.ts —— 每周清单（GTD）
  'Sort the Inbox': '整理收件箱',
  'Anything on your mind?': '有什么想记下的吗？',
  'Look back': '回顾过去',
  Overdue: '逾期',
  'Look ahead': '往后看',
  'Review projects': '回顾项目',
  'Waiting a long time': '等了很久',

  // guided.ts —— Ask 的议程
  'Sort out overdue': '处理逾期',
  'Weekly review': '每周回顾',
  'Not done yet': '尚未完成',
  'Last done {0}': '上次完成于 {0}',
  '{0} waiting over a week': '其中 {0} 条已等了一周以上',

  // pro/weekly.ts —— Pro 每周回顾的步骤
  'Give verdicts': '给出判定',
  'Send what was agreed': '发送已商定的内容',
  'Send the weekly note': '发送每周纪要',
  'Escalations and decisions': '升级事项与决策',
  'Check the portfolio': '检查议题集',
  'Note the value delivered': '记录交付的价值',

  // review-metadata.ts —— 回顾页的状态标签
  'Not reviewed yet': '尚未回顾',
  Due: '到期',
  '{0}d ago': '{0} 天前',

  // guided.ts —— ago()/addedAgo() 拼出的相对时间
  today: '今天',
  yesterday: '昨天',
  'Added {0}': '添加于 {0}',
  '{0} days ago': '{0} 天前',
  '{0} weeks ago': '{0} 周前',
  '{0} months ago': '{0} 个月前',
  '{0} years ago': '{0} 年前',

  // pro/portfolio.ts —— 议题集的就绪项
  Sponsor: '赞助人',
  Owner: '负责人',
  'Why now': '为什么是现在',
  'Done looks like': '完成的样子',
  'Smallest useful step': '最小有用的一步',
  'Not doing': '不做的事',
  'Who decides what': '谁决定什么',
  'Capacity agreed': '已商定的投入',
  'Stop if': '什么情况下停',

  // when-choices.ts —— 「何时」面板与设置里的日期选项（`DAY_CHOICES`，英文原文当 key 用 `t()` 查）
  Today: '今天',
  'This evening': '今晚',
  Tomorrow: '明天',
  'Tomorrow morning': '明天上午',
  'This weekend': '本周末',
  'Next week': '下周',
  'In 2 days': '2 天后',
  'In 3 days': '3 天后',
  'Next month': '下个月',

  // when-choices.ts —— 推迟（Move by）的步长（`MOVE_STEPS`）
  '+1 day': '+1 天',
  '+2 days': '+2 天',
  '+3 days': '+3 天',
  '+1 week': '+1 周',
  '+2 weeks': '+2 周',
  '+1 month': '+1 个月',

  // when-choices.ts —— 一天中时间的默认名字（`DEFAULT_TIMES`，账号里可改；显示时用 `t(name)` 翻译默认名）
  Morning: '上午',
  Noon: '中午',
  Afternoon: '下午',
  Evening: '傍晚',

  // priority-mark-svg.ts —— 优先级标记的读屏名称（低/中/高已在 `./zh` 里，这里补两条）
  'Urgent priority': '紧急优先级',
  'Do now priority': '立即处理优先级',
}
