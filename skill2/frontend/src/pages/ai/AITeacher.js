/**
 * SkillForge AI - AI Teacher Page
 * Get explanations and learn concepts
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  HiAcademicCap, HiPaperAirplane, HiLightBulb, HiBookOpen,
  HiCode, HiSparkles, HiRefresh
} from 'react-icons/hi';
import ReactMarkdown from 'react-markdown';
import { aiAPI } from '../../services/api';
import useAuthStore from '../../store/authStore';
import toast from 'react-hot-toast';

const SUGGESTED_TOPICS = [
  'Explain Object-Oriented Programming',
  'What is REST API?',
  'How does React Virtual DOM work?',
  'Explain Database Normalization',
  'What are Design Patterns?',
  'Explain Big O Notation'
];

export default function AITeacher() {
  const { user } = useAuthStore();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // Add welcome message
    setMessages([{
      role: 'assistant',
      content: `Hello ${user?.name || 'there'}! 👋 I'm your AI Teacher. I can explain programming concepts, answer technical questions, and help you understand complex topics. What would you like to learn today?`
    }]);
  }, [user]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = async (messageText = input) => {
    if (!messageText.trim() || loading) return;

    const userMessage = { role: 'user', content: messageText };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await aiAPI.mentorChat({
        message: messageText,
        context: 'teaching',
        sessionId
      });

      const assistantMessage = {
        role: 'assistant',
        content: response.data.data.response
      };
      setMessages(prev => [...prev, assistantMessage]);

      if (response.data.data.sessionId) {
        setSessionId(response.data.data.sessionId);
      }
    } catch (error) {
      toast.error('Failed to get response');
      setMessages(prev => prev.filter(m => m !== userMessage));
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleNewChat = () => {
    setMessages([{
      role: 'assistant',
      content: `Hello ${user?.name || 'there'}! 👋 I'm your AI Teacher. What would you like to learn today?`
    }]);
    setSessionId(null);
  };

  return (
    <div className="h-[calc(100vh-12rem)] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500 to-secondary-500
                        flex items-center justify-center">
            <HiAcademicCap className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">AI Teacher</h1>
            <p className="text-dark-400 text-sm">Learn concepts and get explanations</p>
          </div>
        </div>
        <button
          onClick={handleNewChat}
          className="btn-ghost text-sm"
        >
          <HiRefresh className="w-4 h-4 mr-2" />
          New Chat
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 pb-4">
        {messages.map((message, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex gap-3 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}
          >
            <div className={`w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center ${
              message.role === 'user'
                ? 'bg-primary-500'
                : 'bg-gradient-to-br from-primary-500 to-secondary-500'
            }`}>
              {message.role === 'user' ? (
                <span className="text-white text-sm font-medium">
                  {user?.name?.charAt(0).toUpperCase() || 'U'}
                </span>
              ) : (
                <HiAcademicCap className="w-4 h-4 text-white" />
              )}
            </div>
            <div className={`max-w-3xl rounded-2xl px-4 py-3 ${
              message.role === 'user'
                ? 'bg-primary-500 text-white'
                : 'bg-dark-800 text-dark-200'
            }`}>
              {message.role === 'assistant' ? (
                <div className="prose prose-invert prose-sm max-w-none">
                  <ReactMarkdown>{message.content}</ReactMarkdown>
                </div>
              ) : (
                <p>{message.content}</p>
              )}
            </div>
          </motion.div>
        ))}

        {loading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-secondary-500
                          flex items-center justify-center">
              <HiAcademicCap className="w-4 h-4 text-white" />
            </div>
            <div className="bg-dark-800 rounded-2xl px-4 py-3">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-dark-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-dark-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-dark-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Topics */}
      {messages.length <= 1 && (
        <div className="mb-4">
          <p className="text-dark-500 text-sm mb-2">Suggested topics:</p>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_TOPICS.map((topic, index) => (
              <button
                key={index}
                onClick={() => handleSend(topic)}
                className="px-3 py-1.5 bg-dark-800 hover:bg-dark-700 rounded-lg text-sm
                         text-dark-300 transition-colors"
              >
                {topic}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="flex gap-3">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Ask me anything..."
          rows={1}
          className="input flex-1 resize-none min-h-12 max-h-32"
          style={{ height: 'auto' }}
        />
        <button
          onClick={() => handleSend()}
          disabled={!input.trim() || loading}
          className="btn-primary px-4"
        >
          <HiPaperAirplane className="w-5 h-5 rotate-90" />
        </button>
      </div>
    </div>
  );
}
