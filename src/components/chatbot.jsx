import React, { useState, useRef, useEffect } from 'react';
import { Input, Button, Card, Avatar, Spin, message } from 'antd';
import { SendOutlined, UserOutlined, RobotOutlined } from '@ant-design/icons';
import axios from 'axios';
import '../css/chatbot.css';

const { TextArea } = Input;

const AGENT_API_URL = 'http://localhost:8000';

const Chatbot = () => {
    const [messages, setMessages] = useState([
        {
            role: 'assistant',
            content: '您好！我是E-BookStore的智能助手，可以帮助您搜索图书、查看图书详情、获取热门图书等。有什么我可以帮助您的吗？',
        },
    ]);
    const [inputValue, setInputValue] = useState('');
    const [loading, setLoading] = useState(false);
    const messagesEndRef = useRef(null);
    const chatContainerRef = useRef(null);

    // 自动滚动到底部
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSend = async () => {
        if (!inputValue.trim() || loading) {
            return;
        }

        const userMessage = {
            role: 'user',
            content: inputValue.trim(),
        };

        // 添加用户消息
        setMessages((prev) => [...prev, userMessage]);
        setInputValue('');
        setLoading(true);

        try {
            // 构建消息历史（只保留最近的对话）
            const recentMessages = [...messages, userMessage].slice(-10);
            const messageHistory = recentMessages.map((msg) => ({
                role: msg.role,
                content: msg.content,
            }));

            // 调用Agent API
            const response = await axios.post(`${AGENT_API_URL}/chat`, {
                messages: messageHistory,
                stream: false,
            });

            if (response.data && response.data.message) {
                const assistantMessage = {
                    role: 'assistant',
                    content: response.data.message,
                };
                setMessages((prev) => [...prev, assistantMessage]);
            } else {
                throw new Error('响应格式错误');
            }
        } catch (error) {
            console.error('发送消息失败:', error);
            message.error('发送消息失败，请检查网络连接或Agent服务是否运行');
            const errorMessage = {
                role: 'assistant',
                content: '抱歉，我暂时无法处理您的请求。请稍后再试。',
            };
            setMessages((prev) => [...prev, errorMessage]);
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

    return (
        <div className="chatbot-container">
            <Card className="chatbot-card" title="智能图书助手">
                <div className="chatbot-messages" ref={chatContainerRef}>
                    {messages.map((msg, index) => (
                        <div
                            key={index}
                            className={`chatbot-message ${msg.role === 'user' ? 'user-message' : 'assistant-message'}`}
                        >
                            <Avatar
                                icon={msg.role === 'user' ? <UserOutlined /> : <RobotOutlined />}
                                className={`chatbot-avatar ${msg.role === 'user' ? 'user-avatar' : 'assistant-avatar'}`}
                            />
                            <div className="chatbot-message-content">
                                <div className="chatbot-message-text">{msg.content}</div>
                            </div>
                        </div>
                    ))}
                    {loading && (
                        <div className="chatbot-message assistant-message">
                            <Avatar icon={<RobotOutlined />} className="chatbot-avatar assistant-avatar" />
                            <div className="chatbot-message-content">
                                <Spin size="small" />
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>
                <div className="chatbot-input-container">
                    <TextArea
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="输入您的问题...（按Enter发送，Shift+Enter换行）"
                        autoSize={{ minRows: 1, maxRows: 4 }}
                        disabled={loading}
                        className="chatbot-input"
                    />
                    <Button
                        type="primary"
                        icon={<SendOutlined />}
                        onClick={handleSend}
                        loading={loading}
                        disabled={!inputValue.trim()}
                        className="chatbot-send-button"
                    >
                        发送
                    </Button>
                </div>
            </Card>
        </div>
    );
};

export default Chatbot;

