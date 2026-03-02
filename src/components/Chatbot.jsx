import { useState, useRef, useEffect } from 'react'
import './Chatbot.css'

// OLLAMA_API: indirizzo dell'API locale di Ollama. Ollama è un software che permette di far girare (e di usare) un modello di intelligenza artificiale in locale.
const OLLAMA_API = 'http://localhost:11434/api/chat'

// MODEL: il nome del modello AI installato localmente che vogliamo usare.
const MODEL = 'qwen2.5-coder:1.5b-base'

const SYSTEM_PROMPT = `Sei un esperto sviluppatore di React, JavaScript, HTML e CSS. Rispondi sempre con competenza, chiarezza e precisione alle domande di programmazione front-end. Fornisci esempi pratici di codice quando possibile e spiega i concetti in modo semplice e dettagliato. Se ti chiedono consigli o best practice, rispondi in modo professionale e aggiornato.`

function Chatbot() {
    const [messages, setMessages] = useState([])
    const [input, setInput] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const messagesEndRef = useRef(null)
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages])
    async function sendMessage(e) {
        e.preventDefault()
        const text = input.trim()
        if (!text || isLoading) return
        const userMessage = { role: 'user', content: text }
        const updatedMessages = [...messages, userMessage]
        setMessages(updatedMessages)
        setInput('')
        setIsLoading(true)
        try {
            const res = await fetch(OLLAMA_API, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    model: MODEL,
                    messages: [
                        { role: 'system', content: SYSTEM_PROMPT },
                        ...updatedMessages.map(m => ({
                            role: m.role,
                            content: m.content
                        }))
                    ],
                    stream: true,
                }),
            })
            if (!res.ok) throw new Error(`Ollama error: ${res.status}`)
            const reader = res.body.getReader()
            const decoder = new TextDecoder()
            let assistantContent = ''
            setMessages(prev => [...prev, { role: 'assistant', content: '' }])
            let lastChunk = '';
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                const chunk = decoder.decode(value, { stream: true });
                if (chunk === lastChunk) continue;
                lastChunk = chunk;
                for (const line of chunk.split('\n').filter(Boolean)) {
                    try {
                        const json = JSON.parse(line);
                        if (json.message?.content) {
                            if (!assistantContent.endsWith(json.message.content)) {
                                assistantContent += json.message.content;
                                setMessages(prev => {
                                    const copy = [...prev];
                                    copy[copy.length - 1] = { role: 'assistant', content: assistantContent };
                                    return copy;
                                });
                            }
                        }
                    } catch {
                    }
                }
            }

        } catch (err) {
            setMessages(prev => [
                ...prev,
                { role: 'assistant', content: `⚠️ Error: ${err.message}` },
            ])
        } finally {
            setIsLoading(false)
        }
    }
    return (
        <div className="chatbot">
            <div className="chatbot-header">
                <h2>💬 AI Chat</h2>
                <span className="chatbot-model">{MODEL}</span>
            </div>
            <div className="chatbot-messages">
                {messages.length === 0 && (
                    <p className="chatbot-empty">Send a message to start chatting!</p>
                )}
                {messages.map((msg, i) => (
                    <div key={i} className={`chatbot-bubble ${msg.role}`}>
                        <span className="chatbot-role">{msg.role === 'user' ? 'You' : 'AI'}</span>
                        <p>{msg.content || (isLoading ? '...' : '')}</p>
                    </div>
                ))}
                <div ref={messagesEndRef} />
            </div>
            <form className="chatbot-input" onSubmit={sendMessage}>
                <input
                    type="text"
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    placeholder="Type your message..."
                    disabled={isLoading}
                />
                <button type="submit" disabled={isLoading || !input.trim()}>
                    {isLoading ? '⏳' : '➤'}
                </button>
            </form>
        </div>
    )
}
export default Chatbot
