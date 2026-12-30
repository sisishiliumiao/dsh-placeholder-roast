window.__ModuleLoader__.load({
  id: 'dsh-placeholder-roast',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const CHANNEL = '/placeholder-roast'
    const WAITING = '……等我想一句损的。'
    const REQUEST_TIMEOUT_MS = 20000
    const SEND_ASSISTANT_CHARS = 12000
    const SEND_USER_CHARS = 4000
    const CACHE = new Map()
    const FALLBACKS = [
      '行吧，轮到你了。',
      '它说完了，你怎么看。',
      '看完了？那该你说了。',
      '别光看，回它一句。',
      '这次先不损了，你说。',
      '好，话筒递给你。',
    ]
    const NATIVE = {
      default: '发消息或创建任务, / 调用指令, @ 文件或对话',
      hero: '描述你想要构建的内容, / 调用指令, @ 文件或对话',
      plan: '描述你的任务以生成计划',
    }

    const EDITOR_NS = 'placeholderRoast'
    const EDITOR_LOCALE = {
      zh: {
        title: '人设',
        intro: '想让吐槽换种脾气，就改这里的文字。它只决定说话的人设，提示词里的分寸（不骂人、不拿用户开涮、严肃话题收敛）仍然在。',
        label: '人设文本',
        placeholder: '留空就用内置默认人设。也可以写：你是个嘴毒又好笑的老同事，专挑回复里最装、最绕、最没用的地方扎一句……',
        save: '保存人设',
        saving: '保存中…',
        saved: '已保存。下一轮新回复后会按这版人设生成。',
        reset: '恢复内置默认',
        loading: '正在读取当前人设…',
        retry: '重新读取',
        loadFailed: '读取人设失败',
        saveFailed: '保存人设失败',
        tooLong: '太长了，最多',
        modeDefault: '当前：内置默认人设',
        modeCustom: '当前：自定义人设',
        showDefault: '看看内置默认人设',
        hint: '留空保存，就切回内置默认。保存后插件会重载。',
      },
      en: {
        title: 'Persona',
        intro: 'Change the temper of the roast by editing this text. It only sets the voice; the prompt rules still apply: no abuse, no targeting the user, and a gentler tone for serious topics.',
        label: 'Persona text',
        placeholder: 'Leave empty for the built-in persona. Or write: a sharp-tongued, funny old colleague who pokes at the most pretentious, roundabout or useless bit of the reply…',
        save: 'Save persona',
        saving: 'Saving…',
        saved: 'Saved. New replies will use this persona.',
        reset: 'Restore built-in default',
        loading: 'Loading the current persona…',
        retry: 'Reload',
        loadFailed: 'Could not load the persona',
        saveFailed: 'Could not save the persona',
        tooLong: 'Too long — the limit is',
        modeDefault: 'Current: built-in default persona',
        modeCustom: 'Current: custom persona',
        showDefault: 'Show the built-in default persona',
        hint: 'Leave it empty and save to switch back to the built-in default. Saving reloads the plugin.',
      },
    }

    const EDITOR_CSS = [
      '.dsh-pr-editor{display:flex;flex-direction:column;gap:10px;max-width:760px;color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.5}',
      '.dsh-pr-editor h4{margin:0;font-size:14px;font-weight:600}',
      '.dsh-pr-editor p{margin:0;color:var(--dsw-alias-label-secondary)}',
      '.dsh-pr-editor textarea{box-sizing:border-box;width:100%;min-height:132px;resize:vertical;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);padding:10px 12px;font:inherit;line-height:1.55}',
      '.dsh-pr-editor textarea:focus-visible{outline:none;border-color:var(--dsw-alias-brand-primary);box-shadow:0 0 0 1px var(--dsw-alias-brand-primary)}',
      '.dsh-pr-editor textarea:disabled{opacity:.6}',
      '.dsh-pr-editor button{appearance:none;border:1px solid var(--dsw-alias-border-l2);border-radius:7px;background:transparent;color:var(--dsw-alias-label-primary);padding:5px 12px;font:inherit;cursor:pointer}',
      '.dsh-pr-editor button:hover:not(:disabled){border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}',
      '.dsh-pr-editor button:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
      '.dsh-pr-editor button:disabled{opacity:.45;cursor:default}',
      '.dsh-pr-editor .dsh-pr-primary{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary);font-weight:600}',
      '.dsh-pr-editor .dsh-pr-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}',
      '.dsh-pr-editor .dsh-pr-spacer{flex:1 1 auto}',
      '.dsh-pr-editor .dsh-pr-meta{color:var(--dsw-alias-label-secondary);font-size:12px}',
      '.dsh-pr-editor .dsh-pr-over{color:var(--dsw-alias-state-error-primary)}',
      '.dsh-pr-editor .dsh-pr-ok{color:var(--dsw-alias-state-success-primary)}',
      '.dsh-pr-editor .dsh-pr-err{color:var(--dsw-alias-state-error-primary)}',
      '.dsh-pr-editor details{font-size:12px;color:var(--dsw-alias-label-secondary)}',
      '.dsh-pr-editor summary{cursor:pointer}',
      '.dsh-pr-editor .dsh-pr-default{margin-top:6px;white-space:pre-wrap}',
    ].join('\n')

    function hashString(text) {
      let hash = 2166136261
      for (let i = 0; i < text.length; i++) {
        hash ^= text.charCodeAt(i)
        hash = Math.imul(hash, 16777619)
      }
      return hash >>> 0
    }

    function fallbackFor(key) {
      return FALLBACKS[hashString(String(key)) % FALLBACKS.length]
    }

    function clipForWire(text, limit) {
      const chars = Array.from(String(text ?? ''))
      if (chars.length <= limit) return chars.join('')
      const head = Math.floor(limit * 0.65)
      const tail = limit - 1 - head
      return chars.slice(0, head).join('') + '\n…\n' + chars.slice(-tail).join('')
    }

    function textFromContent(content) {
      if (!Array.isArray(content)) return ''
      return content
        .filter(block => block && block.type === 'text' && typeof block.text === 'string')
        .map(block => block.text)
        .join('\n')
        .trim()
    }

    function textFromAssistantBlocks(blocks) {
      if (!Array.isArray(blocks)) return ''
      return blocks
        .filter(block => block && (block.kind === 'text' || block.type === 'text') && typeof block.text === 'string')
        .map(block => block.text)
        .join('\n')
        .trim()
    }

    /** Pick the latest finalized assistant text and the user turn that led to it (0.3 snapshot). */
    function latestExchangeFromLegacy(nodes) {
      if (!Array.isArray(nodes)) return null
      let assistantIndex = -1
      let assistantText = ''
      for (let i = nodes.length - 1; i >= 0; i--) {
        const node = nodes[i]
        if (!node || node.kind !== 'assistant') continue
        const text = textFromAssistantBlocks(node.blocks)
        if (!text) continue
        assistantIndex = i
        assistantText = text
        break
      }
      if (assistantIndex < 0) return null

      let userText = ''
      for (let i = assistantIndex - 1; i >= 0; i--) {
        const node = nodes[i]
        if (!node || (node.kind !== 'user' && node.kind !== 'steering')) continue
        const text = textFromContent(node.content)
        if (text) {
          userText = text
          break
        }
      }

      const assistant = nodes[assistantIndex]
      const key = assistant.messageId ? `m:${assistant.messageId}` : `s:${assistant.seq}`
      return { key, assistantText, userText }
    }

    /** Pick the latest finalized assistant text from the 0.4 ChatSnapshot node store. */
    function latestExchangeFromChat(snapshot) {
      const order = snapshot.order
      if (!Array.isArray(order) || !snapshot.nodes || typeof snapshot.nodes.get !== 'function') return null
      let assistantIndex = -1
      let assistantNode = null
      let assistantText = ''
      for (let i = order.length - 1; i >= 0; i--) {
        const node = snapshot.nodes.get(order[i])
        if (!node || node.kind !== 'assistant-step' || !node.data) continue
        if (node.data.status === 'running') continue
        const text = textFromAssistantBlocks(node.data.blocks ?? node.data.finalNode?.blocks)
        if (!text) continue
        assistantIndex = i
        assistantNode = node
        assistantText = text
        break
      }
      if (assistantIndex < 0) return null

      let userText = ''
      for (let i = assistantIndex - 1; i >= 0; i--) {
        const node = snapshot.nodes.get(order[i])
        if (!node || (node.kind !== 'user' && node.kind !== 'steering')) continue
        const text = textFromContent(node.data && node.data.content)
        if (text) {
          userText = text
          break
        }
      }

      return {
        key: `k:${assistantNode.key}`,
        assistantText,
        userText,
      }
    }

    /** Accept both the 0.3 legacy slice and the 0.4 node-store snapshot shape. */
    function latestExchange(snapshot) {
      if (!snapshot || typeof snapshot !== 'object') return null
      try {
        if (snapshot.legacy && Array.isArray(snapshot.legacy.nodes)) {
          return latestExchangeFromLegacy(snapshot.legacy.nodes)
        }
        return latestExchangeFromChat(snapshot)
      } catch {
        // A future snapshot shape must not crash the composer slot.
        return null
      }
    }

    function hasUserMessage(snapshot) {
      if (!snapshot || typeof snapshot !== 'object') return false
      try {
        if (snapshot.legacy && Array.isArray(snapshot.legacy.nodes)) {
          return snapshot.legacy.nodes.some(node => node && (node.kind === 'user' || node.kind === 'steering'))
        }
        if (!Array.isArray(snapshot.order) || !snapshot.nodes || typeof snapshot.nodes.get !== 'function') return false
        return snapshot.order.some(key => {
          const node = snapshot.nodes.get(key)
          return node && (node.kind === 'user' || node.kind === 'steering')
        })
      } catch {
        return false
      }
    }

    function nativeText(translate, name) {
      const fallback = NATIVE[name] ?? NATIVE.default
      if (typeof translate !== 'function') return fallback
      try {
        const value = translate(`placeholder.${name}`)
        return typeof value === 'string' && value.trim() ? value : fallback
      } catch {
        return fallback
      }
    }

    function RoastPlaceholder(props) {
      const { sessionId, useChat, useSessionStatus, useProjection, connection, translate } = props
      const chat = useChat(snapshot => snapshot) ?? null
      const running = useSessionStatus(status => {
        const entry = status.get(sessionId)
        return entry ? entry.running : undefined
      })
      const planActive = useProjection('plan', plan => (
        plan !== undefined && (plan.pending ? !plan.active : plan.active)
      ))

      const latest = React.useMemo(() => latestExchange(chat), [chat])
      const hasUser = React.useMemo(() => hasUserMessage(chat), [chat])
      const [answer, setAnswer] = React.useState(null)

      React.useEffect(() => {
        if (!latest || running === true || planActive === true) return
        const fullKey = `${sessionId}\u0000${latest.key}`
        const hit = CACHE.get(fullKey)
        if (hit !== undefined) {
          setAnswer(previous => (
            previous && previous.key === latest.key && previous.text === hit
              ? previous
              : { key: latest.key, text: hit }
          ))
          return
        }

        let cancelled = false
        setAnswer(previous => (
          previous && previous.key === latest.key ? previous : { key: latest.key, text: null }
        ))

        const timer = setTimeout(() => {
          if (cancelled) return
          CACHE.set(fullKey, fallbackFor(fullKey))
          setAnswer({ key: latest.key, text: CACHE.get(fullKey) })
        }, REQUEST_TIMEOUT_MS)

        void (async () => {
          let text = null
          try {
            const result = await connection.rpc.call(CHANNEL, 'get', {
              sessionId,
              messageKey: latest.key,
              assistantText: clipForWire(latest.assistantText, SEND_ASSISTANT_CHARS),
              userText: clipForWire(latest.userText, SEND_USER_CHARS),
            })
            if (result && result.ok && result.value && typeof result.value.text === 'string') {
              const candidate = result.value.text.trim()
              if (candidate) text = candidate
            }
          } catch {
            // A missing Host half or a disconnected transport still leaves a usable placeholder.
          }
          if (text === null) text = fallbackFor(fullKey)
          CACHE.set(fullKey, text)
          clearTimeout(timer)
          if (!cancelled) setAnswer({ key: latest.key, text })
        })()

        return () => {
          cancelled = true
          clearTimeout(timer)
        }
      }, [sessionId, latest, running, planActive, connection])

      if (planActive === true) return nativeText(translate, 'plan')
      if (!latest) {
        return nativeText(translate, hasUser ? 'default' : 'hero')
      }
      if (running === true) return nativeText(translate, 'default')

      const fullKey = `${sessionId}\u0000${latest.key}`
      let shown
      if (answer && answer.key === latest.key && typeof answer.text === 'string') shown = answer.text
      else shown = CACHE.get(fullKey)
      if (shown) return shown
      return WAITING
    }

    /** The bundle-detail "Persona" form, registered in plugins.bundle.config. */
    function PersonaEditor(props) {
      const { connection, translate: t } = props
      const fieldId = React.useId()
      const helpId = React.useId()
      const [phase, setPhase] = React.useState('loading')
      const [draft, setDraft] = React.useState('')
      const [saved, setSaved] = React.useState('')
      const [defaultPersona, setDefaultPersona] = React.useState('')
      const [limit, setLimit] = React.useState(1200)
      const [notice, setNotice] = React.useState(null)
      const [busy, setBusy] = React.useState(false)
      const [reload, setReload] = React.useState(0)

      React.useEffect(() => {
        let cancelled = false
        setPhase('loading')
        setNotice(null)
        void (async () => {
          let value = null
          let error = null
          try {
            const result = await connection.rpc.call(CHANNEL, 'persona-get', {})
            if (result && result.ok && result.value) value = result.value
            else error = result && result.error ? result.error.message : ''
          } catch (caught) {
            error = caught && caught.message ? caught.message : String(caught)
          }
          if (cancelled) return
          if (value) {
            const persona = typeof value.persona === 'string' ? value.persona : ''
            setDraft(persona)
            setSaved(persona)
            setDefaultPersona(typeof value.defaultPersona === 'string' ? value.defaultPersona : '')
            setLimit(Number.isFinite(value.maxLength) && value.maxLength > 0 ? value.maxLength : 1200)
            setPhase('ready')
          } else {
            setPhase('error')
            setNotice({ kind: 'error', text: t('loadFailed') + (error ? '：' + error : '') })
          }
        })()
        return () => { cancelled = true }
      }, [connection, reload, t])

      const trimmed = draft.trim()
      const dirty = trimmed !== saved.trim()
      const count = Array.from(draft).length
      const over = count > limit

      const savePersona = async (next) => {
        if (busy) return
        const text = String(next).trim()
        if (Array.from(text).length > limit) {
          setNotice({ kind: 'error', text: t('tooLong') + ' ' + limit })
          return
        }
        setBusy(true)
        setNotice(null)
        try {
          const result = await connection.rpc.call(CHANNEL, 'persona-set', { persona: text })
          if (result && result.ok) {
            setSaved(text)
            setDraft(text)
            setNotice({ kind: 'ok', text: t('saved') })
          } else {
            const message = result && result.error && result.error.message ? result.error.message : ''
            setNotice({ kind: 'error', text: t('saveFailed') + (message ? '：' + message : '') })
          }
        } catch (caught) {
          setNotice({ kind: 'error', text: t('saveFailed') + '：' + (caught && caught.message ? caught.message : String(caught)) })
        } finally {
          setBusy(false)
        }
      }

      if (props.view === 'summary') {
        if (phase !== 'ready') return null
        return saved.trim() ? t('modeCustom') : t('modeDefault')
      }

      return h('div', { className: 'dsh-pr-editor' },
        h('style', null, EDITOR_CSS),
        h('h4', null, t('title')),
        h('p', null, t('intro')),
        phase === 'loading' ? h('p', { role: 'status' }, t('loading')) : null,
        phase === 'error' ? h('div', { className: 'dsh-pr-row' },
          h('span', { role: 'alert', className: 'dsh-pr-err' }, notice ? notice.text : t('loadFailed')),
          h('button', { type: 'button', onClick: () => setReload(value => value + 1) }, t('retry')),
        ) : null,
        phase === 'ready' ? h(React.Fragment, null,
          h('label', { htmlFor: fieldId, className: 'dsh-pr-meta' }, t('label')),
          h('textarea', {
            id: fieldId,
            value: draft,
            disabled: busy,
            placeholder: t('placeholder'),
            'aria-describedby': helpId,
            spellCheck: false,
            onChange: event => { setDraft(event.target.value); setNotice(null) },
          }),
          h('div', { className: 'dsh-pr-row' },
            h('span', { className: over ? 'dsh-pr-meta dsh-pr-over' : 'dsh-pr-meta' }, count + ' / ' + limit),
            h('span', { className: 'dsh-pr-spacer' }),
            h('span', { className: 'dsh-pr-meta' }, saved.trim() ? t('modeCustom') : t('modeDefault')),
          ),
          h('div', { className: 'dsh-pr-row' },
            h('button', {
              type: 'button',
              className: 'dsh-pr-primary',
              disabled: busy || !dirty || over,
              onClick: () => void savePersona(draft),
            }, busy ? t('saving') : t('save')),
            h('button', {
              type: 'button',
              disabled: busy || (saved.trim() === '' && trimmed === ''),
              onClick: () => {
                setDraft('')
                setNotice(null)
                void savePersona('')
              },
            }, t('reset')),
          ),
          notice ? h('p', {
            role: notice.kind === 'ok' ? 'status' : 'alert',
            className: notice.kind === 'ok' ? 'dsh-pr-ok' : 'dsh-pr-err',
          }, notice.text) : null,
          h('p', { id: helpId, className: 'dsh-pr-meta' }, t('hint')),
          defaultPersona ? h('details', null,
            h('summary', null, t('showDefault')),
            h('p', { className: 'dsh-pr-default' }, defaultPersona),
          ) : null,
        ) : null,
      )
    }

    return {
      inject: ['slots', 'connection', 'locale'],
      apply(ctx) {
        const connection = ctx.connection
        const translate = ctx.locale.bind('conversation')
        ctx.effect(
          () => ctx.locale.register(EDITOR_NS, EDITOR_LOCALE),
          'placeholder-roast: persona editor locale',
        )
        const editorT = ctx.locale.bind(EDITOR_NS)
        ctx.slots.inject('conversation.input.placeholder', () => ctx.slots.register(
          {
            name: 'conversation.input.placeholder',
            select: owner => (owner && owner.sessionId ? true : null),
          },
          props => h(RoastPlaceholder, { ...props, connection, translate }),
        ))
        ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register(
          {
            name: 'plugins.bundle.config',
            key: 'dsh-placeholder-roast',
          },
          props => h(PersonaEditor, { ...props, connection, translate: editorT }),
        ))
      },
    }
  },
})
