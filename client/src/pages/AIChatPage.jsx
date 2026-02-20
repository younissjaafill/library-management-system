import { useState } from 'react'
import { useApi } from '../hooks/useApi'
import { Bot, Send, User, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function AIChatPage() {
  const api = useApi()
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Hi! I'm your library assistant. Ask me for book recommendations, help finding a genre, or anything about our library!" }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [recommendations, setRecommendations] = useState([])

  const sendMessage = async () => {
    if (!input.trim()) return
    const newMessages = [...messages, { role: 'user', content: input }]
    setMessages(newMessages)
    setInput('')
    setLoading(true)

    // Run chat and recommendations in parallel
    const [chatRes, recRes] = await Promise.allSettled([
      api.post('/api/ai/chat', { messages: newMessages }),
      api.post('/api/ai/recommend', { prompt: input })
    ])

    if (chatRes.status === 'fulfilled') {
      setMessages(m => [...m, { role: 'assistant', content: chatRes.value.data.reply }])
    }
    if (recRes.status === 'fulfilled' && recRes.value.data.length) {
      setRecommendations(recRes.value.data)
    }
    setLoading(false)
  }

  return (
    <div className="flex gap-4 h-[calc(100vh-9rem)]">

      {/* ── Chat Panel ── */}
      <div className="flex flex-col flex-1 bg-white border rounded-xl shadow-sm min-h-0">
        {/* Header */}
        <div className="flex items-center gap-2 px-4 py-3 border-b shrink-0">
          <Bot className="text-purple-600" size={20} />
          <h1 className="text-lg font-bold text-gray-800">AI Library Assistant</h1>
        </div>

        {/* Messages — grows to fill space */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
          {messages.map((m, i) => (
            <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${m.role === 'user' ? 'bg-blue-600' : 'bg-purple-600'}`}>
                {m.role === 'user' ? <User size={16} className="text-white" /> : <Bot size={16} className="text-white" />}
              </div>
              <div className={`max-w-sm rounded-lg px-4 py-2 text-sm ${m.role === 'user' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-800'}`}>
                {m.content}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center">
                <Bot size={16} className="text-white" />
              </div>
              <div className="bg-gray-100 rounded-lg px-4 py-2">
                <span className="inline-flex gap-1">
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay:'0.1s'}} />
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay:'0.2s'}} />
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Input — pinned to bottom */}
        <div className="border-t p-4 flex gap-2 shrink-0">
          <input
            className="flex-1 border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            placeholder="Ask for recommendations, help finding a book..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && sendMessage()}
          />
          <button onClick={sendMessage} disabled={loading}
            className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 disabled:opacity-50">
            <Send size={16} />
          </button>
        </div>
      </div>

      {/* ── Recommendations Side Panel ── */}
      {recommendations.length > 0 && (
        <div className="w-72 flex flex-col bg-white border rounded-xl shadow-sm min-h-0">
          <div className="flex items-center gap-2 px-4 py-3 border-b shrink-0">
            <Sparkles size={16} className="text-yellow-500" />
            <h2 className="font-semibold text-gray-700 text-sm">Recommended for You</h2>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-0">
            {recommendations.map(book => (
              <Link key={book.id} to={`/books/${book.id}`}
                className="block bg-gray-50 border rounded-lg p-3 hover:shadow-md hover:bg-white transition">
                <p className="font-semibold text-sm text-gray-800 line-clamp-1">{book.title}</p>
                <p className="text-xs text-gray-500 line-clamp-1">{book.author}</p>
                <p className="text-xs text-purple-600 mt-1 italic line-clamp-2">{book.reason}</p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
