# 输入框吐槽

[![npm version](https://img.shields.io/npm/v/dsh-placeholder-roast?label=npm)](https://www.npmjs.com/package/dsh-placeholder-roast) [![npm downloads](https://img.shields.io/npm/dw/dsh-placeholder-roast?label=weekly%20downloads)](https://www.npmjs.com/package/dsh-placeholder-roast)

把 DSH 输入框原本的灰色占位提示，换成你本人看完上一条回复后，当场对助手说的一句吐槽——不是任务总结，也不是战报。只有输入框为空、当前空闲的时候才会出现；一开始打字就自然藏回去。

> 助手只改了三行，却回了一大篇 →「我靠，输出啥输出了这么多，只改了三行不要浪费我的token啊」

## 它做什么

- 通过 `conversation.input.placeholder` slot 替换原生占位文字，不改输入框本身。
- 输入框空下来时，把最近一条用户消息和最近一条 assistant 文本回复（截断后）交给当前默认模型，生成一句你本人对助手的即时反应，例如当前默认的 `deepseek-flash`。
- 默认语气是嘴上不饶人的本人吐槽；想换成别的脾气，填 `persona` 配置即可。
- 也可以直接到「插件」页打开「输入框吐槽」，在页面上的「人设」框里编写、保存，或恢复内置默认。
- 按 `sessionId + assistant messageId` 在 Host 内存里缓存；重启 DSH 后缓存会清空。同一轮只生成一次。
- 模型失败、超时或者没有可用路由时，用一句内置兜底句，不会把占位提示留空。
- Plan 模式、回复进行中、空白会话等状态沿用原生提示文案（通过界面的 locale 读取）。

## 费用与隐私

每轮回复结束后，输入框空下来时最多多发一次小模型请求。只发送最近一条用户消息和助手回复的截断内容（回复默认保留头尾共 2400 字符，用户消息 600 字符），不发送整段会话、系统提示或工具日志。生成请求和结果不会写入会话日志；结果只缓存在 Host 进程内存里。

不想用了，到「插件」页停用 **输入框吐槽** 即可，占位提示会马上恢复原样。

## 配置

`dsh-placeholder-roast` 的插件配置（全部可选，填写在 profile 的 `cordis.patch.yml` 里该行的 `config` 下）：

| 字段 | 默认 | 含义 |
|---|---|---|
| `maxChars` | `44` | 吐槽最多保留多少字符，范围 8–60 |
| `maxInputChars` | `2400` | 送给模型的 assistant 回复上限，超长保留开头和结尾，范围 200–8000 |
| `maxUserChars` | `600` | 送给模型的用户消息上限；`0` 表示不发送用户消息，范围 0–4000 |
| `maxOutputTokens` | `512` | 单次生成最多多少输出 token，范围 16–1024 |
| `temperature` | `1` | 生成温度，范围 0–2 |
| `timeoutMs` | `12000` | 单次生成的超时毫秒数，范围 1000–60000 |
| `recentLimit` | `5` | 提示词里列出的“最近用过”句子的数量，用来避免重复；`0` 关闭，范围 0–12 |
| `provider`、`model` | 空 | 同时填写才生效；不填则跟随「默认模型」设置 |
| `reasoningEffort` | 空 | 空则跟随所选模型/默认模型设置 |
| `persona` | 空（内置本人吐槽） | 自定义脾气和说话口味，最多 1200 字；可在插件详情页的「人设」框编辑；填了会替换内置默认人设 |

例如想固定用便宜的小模型：

```yaml
config:
  provider: deepseek-account
  model: deepseek-flash
  maxChars: 44
```

## 改人设

在「插件」页打开「输入框吐槽」，页面上的「人设」框里写完点「保存人设」；
点「恢复内置默认」会清空并切回内置默认。保存后插件按新配置重载，下一轮新回复生效。
人设最多 1200 字。

也可以不用界面，直接在 profile 的 `cordis.patch.yml` 末尾加一条覆盖
（Windows 桌面的文件在 `%USERPROFILE%\.dsh\profiles\desktop\cordis.patch.yml`）：

```yaml
- id: dsh-placeholder-roast
  name: dsh-placeholder-roast
  config:
    persona: |-
      你脾气急、嘴上不饶人，看见助手小题大做就忍不住假夸两句再拆穿，烦了会直接翻白眼。只损助手这轮操作，不骂人。
```

保存后插件会自动重载。`persona` 只决定脾气、损劲和说话口味；“写这句话的是用户本人、直接在跟助手说话、不要做任务总结”是系统硬规则，不受人设覆盖。提示词里的安全边界
（不拿用户开涮、严肃话题收敛、长度限制等）仍然生效。不填就用内置默认人设。
也可以直接把想要的关键词告诉我，比如「没耐心的甲方本人」「假夸型阴阳人」
「心疼 token 的刻薄打工人」「翻白眼但不多话」。

## 版本升级

- `engines.dsh` 覆盖 0.3.x 和整个 0.4.x（包括后续 0.4 rc），普通版本升级不需要重新改版本号。
- Host 会等 WebServer 可用后再注册 RPC。缺少这个服务或接口变化时，只停用生成功能并退回兜底句，不再让整条插件加载失败。
- Client 同时识别 0.3 的旧回复节点和 0.4 的 ChatSnapshot 节点存储；形状认不出来时退回原生占位文字，不把输入框弄崩。
- 这不是“永不失效”的保证：DSH 若重命名或移除底层 API，仍然需要发布适配版。当前覆盖到 0.4.0-rc.2。

## 已知边界

- 这是给中文吐槽写的展示：生成的人设和提示词是中文的，英文界面下标题等其他界面文案会本地化，吐槽本身仍是中文。
- 输入框带文字/附件、不可输入或正在使用排队插话提示时，DSH 自己不会渲染这个 slot；插件不会改写这些规则。
- 生成的句子偶尔会不中听或没接住梗。可以关掉插件；当前没有单独的「重摇一句」按钮。
- 仅支持 DSH Web / Desktop 这套包含 `conversation.input.placeholder` 的界面（已验证 0.3.0-rc.5、0.4.0-rc.1 和 0.4.0-rc.2）。
