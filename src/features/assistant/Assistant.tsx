import { useEffect, useState } from 'react';
import { Bot, Paperclip, Send, BookOpen } from 'lucide-react';
import { Card, PageTitle, Badge } from '../../components/ui';
import {
  chatWithOllama,
  listOllamaModels,
  OLLAMA_BASE_URL,
  type OllamaChatMessage,
} from '../../services/ollama';

type Msg = {
  role: 'assistant' | 'user';
  text: string;
  citations?: string[];
  isError?: boolean;
};

const AUDIT_STANDARD = 'ISO/IEC 27001:2022';
const RELATED_FINDING = 'F-001 · Pending review';

export default function Assistant() {
  const [text, setText] = useState('');
  const [models, setModels] = useState<string[]>(['llama3.2:latest']);
  const [selectedModel, setSelectedModel] = useState<string>('llama3.2:latest');
  const [statusTone, setStatusTone] = useState<'success' | 'warning'>('warning');
  const [statusLabel, setStatusLabel] = useState<string>('Connecting...');
  const [sending, setSending] = useState(false);

  const [messages, setMessages] = useState<Msg[]>([
    {
      role: 'assistant',
      text: `Hello. I can help you interpret your audit evidence, understand ${AUDIT_STANDARD} requirements, and explore findings using Ollama (${OLLAMA_BASE_URL}). Verify every response against source documents.`,
      citations: [`${AUDIT_STANDARD} · A.5.1`, RELATED_FINDING],
    },
  ]);

  useEffect(() => {
    let active = true;
    listOllamaModels(OLLAMA_BASE_URL)
      .then((found) => {
        if (!active) return;
        if (found.length > 0) {
          setModels(found);
          setSelectedModel((prev) => (found.includes(prev) ? prev : found[0]));
        }
        setStatusTone('success');
        setStatusLabel('Ready');
      })
      .catch(() => {
        if (!active) return;
        setStatusTone('warning');
        setStatusLabel('Offline / Check CORS');
      });

    return () => {
      active = false;
    };
  }, []);

  const send = async (value = text) => {
    const prompt = value.trim();
    if (!prompt || sending) return;

    const nextMessages: Msg[] = [...messages, { role: 'user', text: prompt }];
    setMessages(nextMessages);
    setText('');
    setSending(true);

    const apiMessages: OllamaChatMessage[] = [
      {
        role: 'system',
        content: `You are an ISO Audit Assistant for ${AUDIT_STANDARD} (related finding: ${RELATED_FINDING}). Provide structured, practical audit guidance on controls, evidence requirements, gaps, and remediation, and remind the user to verify against source records.`,
      },
      ...nextMessages.map((m) => ({
        role: m.role,
        content: m.text,
      })),
    ];

    try {
      const reply = await chatWithOllama({
        baseUrl: OLLAMA_BASE_URL,
        model: selectedModel,
        messages: apiMessages,
      });

      setStatusTone('success');
      setStatusLabel('Ready');
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: reply || 'No response text was returned by the model.',
          citations: [`${AUDIT_STANDARD} · A.5.1`, RELATED_FINDING],
        },
      ]);
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Unable to reach Ollama server.';
      setStatusTone('warning');
      setStatusLabel('Error');
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: `Could not reach ${OLLAMA_BASE_URL} (${detail}). Ensure Ollama is running on 10.10.0.86:11434 and allows requests from this origin.`,
          isError: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <PageTitle
        title="Audit assistant"
        subtitle="Ask questions about standards, evidence and findings in your audit workspace."
      />
      <div className="chat-layout">
        <Card className="chat-card">
          <div className="chat-header">
            <div className="assistant-avatar">
              <Bot />
            </div>
            <div style={{ flex: 1 }}>
              <b>ISO Audit Assistant</b>
              <small>Evidence-aware workspace assistant · {selectedModel}</small>
            </div>
            {models.length > 0 && (
              <select
                aria-label="Ollama model"
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                disabled={sending}
                style={{ marginRight: 8 }}
              >
                {models.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            )}
            <Badge tone={statusTone}>{statusLabel}</Badge>
          </div>

          <div className="chat-messages">
            {messages.map((m, i) => (
              <div className={`message ${m.role}`} key={i}>
                <div className="message-avatar">{m.role === 'assistant' ? <Bot size={16} /> : 'You'}</div>
                <div className="message-body">
                  <p>{m.text}</p>
                  {m.citations && (
                    <div className="citation-row">
                      {m.citations.map((c) => (
                        <span className="citation" key={c}>
                          <BookOpen size={12} />
                          {c}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {sending && (
              <div className="message assistant">
                <div className="message-avatar">
                  <Bot size={16} />
                </div>
                <div className="message-body">
                  <p>Thinking with {selectedModel}...</p>
                </div>
              </div>
            )}
          </div>

          <div className="suggestions">
            {[
              'Summarise the major gaps',
              'What evidence is needed for A.5.1?',
              'Explain the audit confidence score',
            ].map((x) => (
              <button key={x} type="button" disabled={sending} onClick={() => send(x)}>
                {x}
              </button>
            ))}
          </div>

          <div className="chat-input">
            <button className="icon-button" type="button" title="Attach context">
              <Paperclip size={17} />
            </button>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send()}
              placeholder="Ask a question about your audit..."
              disabled={sending}
            />
            <button className="btn primary" type="button" disabled={sending} onClick={() => send()}>
              <Send size={15} /> {sending ? 'Sending...' : 'Send'}
            </button>
          </div>
        </Card>

        <Card>
          <h3>Conversation context</h3>
          <p className="muted">Current audit</p>
          <b>{AUDIT_STANDARD}</b>
          <p className="muted">Related finding</p>
          <Badge tone="warning">{RELATED_FINDING}</Badge>
          <p className="muted" style={{ marginTop: 12 }}>
            Model endpoint
          </p>
          <small>{OLLAMA_BASE_URL}</small>
          <div className="draft-note">
            <Bot size={16} /> Assistant responses are drafts. Verify every answer against the cited
            source and applicable edition.
          </div>
        </Card>
      </div>
    </>
  );
}