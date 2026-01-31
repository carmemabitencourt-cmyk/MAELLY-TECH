/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { GoogleGenAI, Chat } from "@google/genai";

const App = () => {
  // State for activities
  const [activities, setActivities] = useState([
    { id: 1, text: "Desenvolver o protótipo inicial", completed: true },
    { id: 2, text: "Integrar API de IA", completed: true },
    { id: 3, text: "Testar a responsividade", completed: false },
  ]);
  const [newActivityText, setNewActivityText] = useState("");

  // State for AI Chat
  const [ai, setAi] = useState(null);
  const [chat, setChat] = useState(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const chatMessagesEndRef = useRef(null);

  useEffect(() => {
    try {
      const genAI = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const chatInstance = genAI.chats.create({
        model: "gemini-2.5-flash",
        config: {
          systemInstruction:
            "Você é um assistente prestativo para um aplicativo de lista de tarefas chamado 'Laboratório de Atividades Inteligente'. Sua função é ajudar os usuários a gerenciar suas tarefas, dar dicas de produtividade e responder a perguntas sobre como usar o aplicativo. Seja conciso e amigável.",
        },
      });
      setAi(genAI);
      setChat(chatInstance);
    } catch (error) {
        console.error("Failed to initialize GoogleGenAI:", error);
        // Display an error message to the user if initialization fails.
        setChatMessages([{ sender: "ai", text: "Desculpe, não consegui me conectar ao serviço de IA. Verifique a configuração da sua chave de API." }]);
    }
  }, []);

  useEffect(() => {
    chatMessagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  const handleAddActivity = (e) => {
    e.preventDefault();
    if (newActivityText.trim() === "") return;
    const newActivity = {
      id: Date.now(),
      text: newActivityText.trim(),
      completed: false,
    };
    setActivities([...activities, newActivity]);
    setNewActivityText("");
  };

  const handleToggleActivity = (id) => {
    setActivities(
      activities.map((activity) =>
        activity.id === id
          ? { ...activity, completed: !activity.completed }
          : activity
      )
    );
  };

  const handleDeleteActivity = (id) => {
    setActivities(activities.filter((activity) => activity.id !== id));
  };

  const handleSendChatMessage = async (e) => {
    e.preventDefault();
    if (chatInput.trim() === "" || !chat || isLoading) return;

    const userMessage = { sender: "user", text: chatInput.trim() };
    setChatMessages((prev) => [...prev, userMessage]);
    setChatInput("");
    setIsLoading(true);

    try {
      const responseStream = await chat.sendMessageStream({ message: userMessage.text });
      
      let aiResponseText = "";
      setChatMessages((prev) => [...prev, { sender: "ai", text: "" }]);

      for await (const chunk of responseStream) {
        aiResponseText += chunk.text;
        setChatMessages((prev) => {
          const newMessages = [...prev];
          newMessages[newMessages.length - 1].text = aiResponseText;
          return newMessages;
        });
      }
    } catch (error) {
      console.error("Error sending message to Gemini:", error);
      setChatMessages((prev) => [...prev, { sender: "ai", text: "Ocorreu um erro ao processar sua mensagem. Tente novamente." }]);
    } finally {
      setIsLoading(false);
    }
  };


  return (
    <div className="app-container">
      <header>
        <h1>Laboratório de Atividades Inteligente</h1>
        <p>Gerencie suas tarefas com a ajuda da IA</p>
      </header>
      <main>
        <form className="activity-form" onSubmit={handleAddActivity}>
          <input
            type="text"
            value={newActivityText}
            onChange={(e) => setNewActivityText(e.target.value)}
            placeholder="Adicionar uma nova atividade..."
            aria-label="Nova atividade"
          />
          <button type="submit">Adicionar</button>
        </form>
        <div className="activity-list">
          {activities.length > 0 ? (
            activities.map((activity) => (
              <div
                key={activity.id}
                className={`activity-card ${
                  activity.completed ? "completed" : ""
                }`}
                aria-live="polite"
              >
                <span
                  onClick={() => handleToggleActivity(activity.id)}
                  className="activity-text"
                  role="button"
                  tabIndex="0"
                  aria-label={`Marcar como ${activity.completed ? 'pendente' : 'concluída'}: ${activity.text}`}
                >
                  {activity.text}
                </span>
                <div className="card-actions">
                  <button
                    onClick={() => handleToggleActivity(activity.id)}
                    className="icon-button complete-button"
                    aria-label={activity.completed ? "Marcar como pendente" : "Marcar como concluída"}
                  >
                    <span className="material-symbols-outlined">{activity.completed ? 'check_circle' : 'radio_button_unchecked'}</span>
                  </button>
                  <button
                    onClick={() => handleDeleteActivity(activity.id)}
                    className="icon-button delete-button"
                    aria-label="Excluir atividade"
                  >
                    <span className="material-symbols-outlined">delete</span>
                  </button>
                </div>
              </div>
            ))
          ) : (
            <p className="empty-state">Nenhuma atividade ainda. Adicione uma para começar!</p>
          )}
        </div>
      </main>

      <div className="chat-widget">
        <button
          className="chat-fab"
          onClick={() => setIsChatOpen(!isChatOpen)}
          aria-label="Abrir chat do assistente de IA"
          aria-expanded={isChatOpen}
        >
          <span className="material-symbols-outlined">{isChatOpen ? 'close' : 'smart_toy'}</span>
        </button>
        {isChatOpen && (
          <div className="chat-window" role="dialog" aria-labelledby="chat-heading">
            <div className="chat-header">
              <h2 id="chat-heading">Assistente IA</h2>
            </div>
            <div className="chat-messages">
              {chatMessages.length === 0 && (
                <div className="ai-message">
                  <p>Olá! Como posso ajudar a organizar suas atividades hoje?</p>
                </div>
              )}
              {chatMessages.map((msg, index) => (
                <div
                  key={index}
                  className={`${msg.sender}-message`}
                  aria-label={`${msg.sender === 'user' ? 'Você' : 'Assistente'} disse: ${msg.text}`}
                  >
                  <p>{msg.text}</p>
                </div>
              ))}
              {isLoading && (
                 <div className="ai-message">
                   <div className="typing-indicator">
                    <span></span><span></span><span></span>
                   </div>
                 </div>
              )}
              <div ref={chatMessagesEndRef} />
            </div>
            <form className="chat-form" onSubmit={handleSendChatMessage}>
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Pergunte algo ao assistente..."
                aria-label="Sua mensagem para o assistente de IA"
                disabled={!chat}
              />
              <button type="submit" disabled={isLoading || !chat}>
                <span className="material-symbols-outlined">send</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

const root = createRoot(document.getElementById("root"));
root.render(<App />);
