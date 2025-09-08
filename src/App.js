import React, { useState, useRef, useEffect } from "react";
import './style.css'

function App() {
  const [input, setInput] = useState("");
  const [streamMessages, setStreamMessages] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // ✅ Always refocus input when generation finishes
  useEffect(() => {
    if (!isGenerating) {
      inputRef.current?.focus();
    }
  }, [isGenerating]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input || isGenerating) return;

    const messageToSend = input;
    setInput("");

    setStreamMessages((prev) => [...prev, { sender: "User", content: messageToSend }]);
    scrollToBottom();
    setIsGenerating(true);

    (async () => {
      try {
        const response = await fetch(
          `http://localhost:8080/stream?message=${encodeURIComponent(messageToSend)}`
        );
        const reader = response.body.getReader();
        const decoder = new TextDecoder("utf-8");

        let botMessage = { sender: "Bot", content: "" };
        setStreamMessages((prev) => [...prev, botMessage]);

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          botMessage.content += chunk;

          setStreamMessages((prev) => {
            const updated = [...prev];
            updated[updated.length - 1] = botMessage;
            return updated;
          });
          scrollToBottom();
        }
      } catch (err) {
        console.error("Stream fetch error:", err);
        setStreamMessages((prev) => [
          ...prev,
          { sender: "System", content: "Error fetching streaming response" },
        ]);
      } finally {
        setIsGenerating(false); // ✅ focus will happen via useEffect
      }
    })();
  };

  const renderMessages = (messages) =>
    messages.map((msg, idx) => (
      <div
        key={idx}
        className={`message ${msg.sender === "User" ? "user-message" : "bot-message"}`}
      >
        <div className="message-sender">{msg.sender}:</div>
        <div className="message-content">{msg.content}</div>
      </div>
    ));

  return (
    <div className="app-container">
      <div className="chat-container">
        <h1 className="chat-title">Chatbot</h1>

        <div className="messages-container">
          <div id="stream-chat">{renderMessages(streamMessages)}</div>
          <div ref={chatEndRef}></div>
        </div>

        <form onSubmit={handleSubmit} className="message-form">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message..."
            className="message-input"
            required
            disabled={isGenerating}
            autoFocus
          />
          <button
            type="submit"
            className="send-button"
            disabled={isGenerating}
          >
            {isGenerating ? "Generating..." : "Send"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default App;
