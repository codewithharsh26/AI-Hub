
import { useState, useEffect, useRef } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import './App.css'

const CHAT_STORAGE_KEY = 'ai-hub-chat-history'
const THEME_STORAGE_KEY = 'ai-hub-theme'
const REQUEST_TIMEOUT_MS = 30000

const API_URL = 'https://ai-hub-jf3e.onrender.com/api/chat'
const UPLOAD_API_URL = 'https://ai-hub-jf3e.onrender.com/api/upload'

function loadTheme() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'light'
      ? 'light'
      : 'dark'
  } catch (error) {
    console.error('Unable to load theme preference.', error)
    return 'dark'
  }
}

function loadChatState() {
  try {
    const savedState = localStorage.getItem(CHAT_STORAGE_KEY)

    if (!savedState) {
      return { conversations: [], activeConversationId: null }
    }

    const parsedState = JSON.parse(savedState)

    const isValid =
      Array.isArray(parsedState.conversations) &&
      parsedState.conversations.every(
        (conversation) =>
          typeof conversation.id === 'string' &&
          typeof conversation.title === 'string' &&
          Array.isArray(conversation.messages) &&
          conversation.messages.every(
            (item) =>
              typeof item.text === 'string' &&
              typeof item.model === 'string',
          ),
      )

    if (!isValid) {
      throw new Error('Saved chat history has an invalid format.')
    }

    const conversations = parsedState.conversations

    const activeConversationId = conversations.some(
      (conversation) =>
        conversation.id === parsedState.activeConversationId,
    )
      ? parsedState.activeConversationId
      : (conversations[0]?.id ?? null)

    return { conversations, activeConversationId }
  } catch (error) {
    console.error('Unable to load saved chat history.', error)
    return { conversations: [], activeConversationId: null }
  }
}

function App() {
  const [selectedModel, setSelectedModel] = useState('Gemini')
  const [theme, setTheme] = useState(loadTheme)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [openChatMenuId, setOpenChatMenuId] = useState(null)

  const [message, setMessage] = useState('')
  const [copiedMessageId, setCopiedMessageId] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [chatState, setChatState] = useState(loadChatState)

  // Document upload states
  const [selectedFile, setSelectedFile] = useState(null)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadStatus, setUploadStatus] = useState('')
  const [uploadedDocument, setUploadedDocument] = useState(null)

  const dropdownRef = useRef(null)
  const conversationRef = useRef(null)
  const messageInputRef = useRef(null)
  const fileInputRef = useRef(null)

  const { conversations, activeConversationId } = chatState

  const activeConversation = conversations.find(
    (conversation) => conversation.id === activeConversationId,
  )

  const messages = activeConversation?.messages ?? []
  const messageCount = messages.length

  // Save theme
  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch (error) {
      console.error('Unable to save theme preference.', error)
    }
  }, [theme])

  // Close model dropdown on outside click
  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setDropdownOpen(false)
      }
    }

    document.addEventListener('mousedown', handleOutsideClick)

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
    }
  }, [])

  // Auto scroll
  useEffect(() => {
    const conversationElement = conversationRef.current

    conversationElement?.scrollTo({
      top: conversationElement.scrollHeight,
      behavior: 'smooth',
    })
  }, [messageCount, isLoading, activeConversationId])

  // Save chat history
  useEffect(() => {
    try {
      localStorage.setItem(
        CHAT_STORAGE_KEY,
        JSON.stringify(chatState),
      )
    } catch (error) {
      console.error('Unable to save chat history.', error)
    }
  }, [chatState])

  function chooseModel(model) {
    setSelectedModel(model)
    setDropdownOpen(false)
  }

  // Select document
  function handleFileChange(event) {
    const file = event.target.files?.[0]

    if (!file) return

    const allowedExtensions = ['pdf', 'docx', 'txt']
    const extension = file.name.split('.').pop().toLowerCase()

    if (!allowedExtensions.includes(extension)) {
      setSelectedFile(null)
      setUploadStatus('Only PDF, DOCX and TXT files are allowed.')
      event.target.value = ''
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setSelectedFile(null)
      setUploadStatus('File size must be less than 10 MB.')
      event.target.value = ''
      return
    }

    setSelectedFile(file)
    setUploadStatus('')
  }

  // Remove selected file
  function removeSelectedFile() {
    if (isUploading) return

    setSelectedFile(null)
    setUploadStatus('')

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  // Upload document to backend
  async function uploadDocument() {
    if (!selectedFile || isUploading) return

    const formData = new FormData()
    formData.append('document', selectedFile)

    setIsUploading(true)
    setUploadStatus('Uploading and processing document...')

    try {
      const response = await fetch(UPLOAD_API_URL, {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.error || data.details || 'Document upload failed.',
        )
      }

      setUploadedDocument({
        documentId: data.documentId,
        originalName: data.originalName,
        totalChunks: data.totalChunks,
      })

      setUploadStatus(
        `Document processed successfully! ${data.totalChunks} chunks created.`,
      )

      setSelectedFile(null)

      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    } catch (error) {
      console.error('Document upload error:', error)

      setUploadStatus(
        error.message || 'Unable to upload document.',
      )
    } finally {
      setIsUploading(false)
    }
  }

  // Copy AI response
  async function copyAiResponse(text, messageId) {
    try {
      await navigator.clipboard.writeText(text)

      setCopiedMessageId(messageId)

      setTimeout(() => {
        setCopiedMessageId((currentId) =>
          currentId === messageId ? null : currentId,
        )
      }, 1500)
    } catch (error) {
      console.error('Unable to copy AI response.', error)
      window.alert('Unable to copy this response to the clipboard.')
    }
  }

  // Edit AI response
  function editAiResponse(text) {
    setMessage(text)
    messageInputRef.current?.focus()
  }

  // New chat
  function startNewChat() {
    if (isLoading) return

    const conversation = {
      id: crypto.randomUUID(),
      title: 'New chat',
      messages: [],
    }

    setChatState((currentState) => ({
      conversations: [
        conversation,
        ...currentState.conversations,
      ],
      activeConversationId: conversation.id,
    }))

    setMessage('')
  }

  // Open previous chat
  function openConversation(conversationId) {
    if (isLoading) return

    setOpenChatMenuId(null)

    setChatState((currentState) => ({
      ...currentState,
      activeConversationId: conversationId,
    }))

    setMessage('')
  }

  // Delete chat
  function deleteConversation(conversationId) {
    if (isLoading) return

    setOpenChatMenuId(null)

    if (!window.confirm('Are you sure you want to delete this chat?')) {
      return
    }

    setChatState((currentState) => ({
      conversations: currentState.conversations.filter(
        (conversation) => conversation.id !== conversationId,
      ),
      activeConversationId:
        currentState.activeConversationId === conversationId
          ? null
          : currentState.activeConversationId,
    }))

    if (activeConversationId === conversationId) {
      setMessage('')
    }
  }

  // Send chat message with RAG document support
  async function sendMessage(event) {
    event.preventDefault()

    const text = message.trim()

    if (!text || isLoading) return

    const conversationId =
      activeConversationId ?? crypto.randomUUID()

    const history = messages.map((item) => ({
      role: item.model === 'You' ? 'user' : 'assistant',
      content: item.text,
    }))

    const userMessage = {
      text,
      model: 'You',
    }

    setChatState((currentState) => {
      const currentConversation =
        currentState.conversations.find(
          (conversation) => conversation.id === conversationId,
        )

      const conversation = currentConversation ?? {
        id: conversationId,
        title: 'New chat',
        messages: [],
      }

      const updatedConversation = {
        ...conversation,
        title:
          conversation.messages.length === 0
            ? text.length > 36
              ? `${text.slice(0, 36)}…`
              : text
            : conversation.title,
        messages: [
          ...conversation.messages,
          userMessage,
        ],
      }

      return {
        conversations: [
          updatedConversation,
          ...currentState.conversations.filter(
            (item) => item.id !== conversationId,
          ),
        ],
        activeConversationId: conversationId,
      }
    })

    setMessage('')
    setIsLoading(true)

    const controller = new AbortController()

    const timeoutId = setTimeout(() => {
      controller.abort()
    }, REQUEST_TIMEOUT_MS)

    const provider =
      selectedModel === 'GPT'
        ? 'openrouter'
        : selectedModel === 'Groq'
          ? 'groq'
          : 'gemini'

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          provider,
          message: text,
          history,
          documentId: uploadedDocument?.documentId || null,
        }),
        signal: controller.signal,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.error || `Request failed (${response.status})`,
        )
      }

      if (
        typeof data.reply !== 'string' ||
        !data.reply.trim()
      ) {
        throw new Error('AI ne empty response diya.')
      }

      setChatState((currentState) => ({
        ...currentState,
        conversations: currentState.conversations.map(
          (conversation) =>
            conversation.id === conversationId
              ? {
                  ...conversation,
                  messages: [
                    ...conversation.messages,
                    {
                      text: data.reply,
                      model: selectedModel,
                    },
                  ],
                }
              : conversation,
        ),
      }))
    } catch (error) {
      console.error(`${selectedModel} chat error:`, error)

      const errorMessage =
        error.name === 'AbortError'
          ? `${selectedModel} response mein 30 seconds se zyada time lag raha hai.`
          : error instanceof TypeError
            ? 'Backend se connection nahi ho pa raha. Server check karo.'
            : error.message || `${selectedModel} se response nahi mila.`

      alert(errorMessage)
    } finally {
      clearTimeout(timeoutId)
      setIsLoading(false)
    }
  }

  return (
    <div className="app" data-theme={theme}>

      {/* Sidebar */}
      <aside className="sidebar">
        <h2>✦ AI Hub</h2>

        <button
          className="new-chat"
          type="button"
          onClick={startNewChat}
          disabled={isLoading}
        >
          + New Chat
        </button>

        <p className="history-title">Your chats</p>

        <nav className="history-list" aria-label="Your chats">
          {conversations.map((conversation) => (
            <div className="history-item-row" key={conversation.id}>
              <button
                className={`history-item${
                  conversation.id === activeConversationId
                    ? ' active'
                    : ''
                }`}
                type="button"
                onClick={() => openConversation(conversation.id)}
                disabled={isLoading}
                aria-current={
                  conversation.id === activeConversationId
                    ? 'page'
                    : undefined
                }
                title={conversation.title}
              >
                {conversation.title}
              </button>

              <div className="history-item-actions">
                <button
                  className="history-menu-trigger"
                  type="button"
                  aria-label={`More options for ${conversation.title}`}
                  aria-expanded={openChatMenuId === conversation.id}
                  disabled={isLoading}
                  onClick={() =>
                    setOpenChatMenuId((openId) =>
                      openId === conversation.id
                        ? null
                        : conversation.id,
                    )
                  }
                >
                  <span aria-hidden="true">⋯</span>
                </button>

                {openChatMenuId === conversation.id && (
                  <div className="history-item-menu">
                    <button
                      type="button"
                      onClick={() => deleteConversation(conversation.id)}
                    >
                      Delete Chat
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <button type="button">⚙ Settings</button>
        </div>
      </aside>

      {/* Main Chat Area */}
      <main className="chat-area">

        <header className="topbar">
          <span>AI Assistant</span>

          <button
            className="theme-toggle"
            type="button"
            aria-label={
              theme === 'dark'
                ? 'Switch to light mode'
                : 'Switch to dark mode'
            }
            title={
              theme === 'dark'
                ? 'Switch to light mode'
                : 'Switch to dark mode'
            }
            onClick={() =>
              setTheme((currentTheme) =>
                currentTheme === 'dark' ? 'light' : 'dark',
              )
            }
          >
            {theme === 'dark' ? (
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
              </svg>
            ) : (
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z" />
              </svg>
            )}
          </button>
        </header>

        {/* Conversation */}
        <section
          className="conversation"
          aria-label="Chat messages"
          ref={conversationRef}
        >
          {messages.length === 0 ? (
            <section className="welcome">
              <div className="ai-icon">✦</div>
              <h1>What can I help with?</h1>
              <p>Your personal AI assistant starts here.</p>
            </section>
          ) : (
            <div
              className="message-list"
              role="log"
              aria-live="polite"
            >
              {messages.map((item, index) => {
                const messageId = `${index}-${item.text}`
                const isAiMessage = item.model !== 'You'

                return (
                  <article
                    className={
                      isAiMessage ? 'ai-message' : 'user-message'
                    }
                    key={messageId}
                  >
                    {isAiMessage ? (
                      <div className="markdown-content">
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={{
                            table: ({ ...props }) => (
                              <div className="markdown-table-wrap">
                                <table {...props} />
                              </div>
                            ),
                          }}
                        >
                          {item.text.replace(/<br\s*\/?>/gi, '\n')}
                        </ReactMarkdown>
                      </div>
                    ) : (
                      <p>{item.text}</p>
                    )}

                    <span>{item.model}</span>

                    {isAiMessage && (
                      <div className="ai-message-actions">
                        <button
                          type="button"
                          aria-label={
                            copiedMessageId === messageId
                              ? 'Response copied'
                              : 'Copy response'
                          }
                          title={
                            copiedMessageId === messageId
                              ? 'Copied'
                              : 'Copy'
                          }
                          onClick={() =>
                            copyAiResponse(item.text, messageId)
                          }
                        >
                          {copiedMessageId === messageId ? (
                            <svg aria-hidden="true" viewBox="0 0 24 24">
                              <path d="m5 12 4 4L19 6" />
                            </svg>
                          ) : (
                            <svg aria-hidden="true" viewBox="0 0 24 24">
                              <rect
                                x="8"
                                y="8"
                                width="12"
                                height="12"
                                rx="2"
                              />
                              <path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" />
                            </svg>
                          )}
                        </button>

                        <button
                          type="button"
                          aria-label="Edit response"
                          title="Edit"
                          onClick={() => editAiResponse(item.text)}
                        >
                          <svg aria-hidden="true" viewBox="0 0 24 24">
                            <path d="M12 20h9" />
                            <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" />
                          </svg>
                        </button>
                      </div>
                    )}
                  </article>
                )
              })}

              {isLoading && (
                <article
                  className="ai-message"
                  aria-label={`${selectedModel} is responding`}
                >
                  <p>Thinking...</p>
                  <span>{selectedModel}</span>
                </article>
              )}
            </div>
          )}
        </section>

        {/* Hidden Document Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,.txt"
          onChange={handleFileChange}
          hidden
          disabled={isUploading}
        />

        {/* Selected Document */}
        {selectedFile && (
          <div className="selected-file">
            <span>📄 {selectedFile.name}</span>

            <button
              type="button"
              onClick={removeSelectedFile}
              disabled={isUploading}
              aria-label="Remove selected file"
            >
              ×
            </button>

            <button
              type="button"
              onClick={uploadDocument}
              disabled={isUploading}
            >
              {isUploading ? 'Processing...' : 'Upload'}
            </button>
          </div>
        )}

        {uploadStatus && (
          <p
            className="upload-status"
            role="status"
            aria-live="polite"
          >
            {uploadStatus}
          </p>
        )}

        {uploadedDocument && (
          <p className="uploaded-document">
            Uploaded: {uploadedDocument.originalName}
            {' · '}
            {uploadedDocument.totalChunks} chunks
          </p>
        )}

        {/* Message Composer */}
        <form className="message-box" onSubmit={sendMessage}>

          {/* Attach Document Button */}
          <button
            type="button"
            className="attach-button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            aria-label="Attach document"
            title="Attach document"
          >
            +
          </button>

          <input
            ref={messageInputRef}
            type="text"
            placeholder="Message AI Hub..."
            aria-label="Write your message"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            disabled={isLoading}
          />

          <div className="model-dropdown" ref={dropdownRef}>
            {dropdownOpen && (
              <div className="model-menu">
                {['GPT', 'Groq', 'Gemini'].map((model) => (
                  <button
                    key={model}
                    type="button"
                    className={selectedModel === model ? 'active' : ''}
                    onClick={() => chooseModel(model)}
                  >
                    <span>{model}</span>
                    {selectedModel === model && <span>✓</span>}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              className="model-selector"
              onClick={() => setDropdownOpen((open) => !open)}
              aria-label="Choose AI model"
              aria-expanded={dropdownOpen}
            >
              <span>{selectedModel}</span>
              <span className="dropdown-arrow">
                {dropdownOpen ? '⌄' : '⌃'}
              </span>
            </button>
          </div>

          <button
            className="mic-button"
            type="button"
            aria-label="Use microphone"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
            >
              <rect
                x="9"
                y="3"
                width="6"
                height="12"
                rx="3"
              />
              <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3m-4 0h8" />
            </svg>
          </button>

          <button
            type="submit"
            aria-label="Send message"
            disabled={isLoading || !message.trim()}
          >
            {isLoading ? '…' : '↑'}
          </button>
        </form>

        <p className="disclaimer">
          AI Hub can make mistakes. Check important information.
        </p>

      </main>
    </div>
  )
}

export default App
