// 文件: layout.jsx (进一步优化：移除 useEffect cleanup，避免自动断开；仅登出时断开)
import { Button, Dropdown, Form, Layout, Menu, Modal, Space, Input, message } from "antd";
import { Content, Footer, Header } from "antd/es/layout/layout";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect, useContext, useCallback, useRef } from "react";
import { UserContext } from "../lib/context";
import { siderMenuItems } from "./layout_Items";
import { UserOutlined } from "@ant-design/icons";
import { BASEURL } from "../service/common";
import { logout } from "../service/user";
import "../css/layout.css";
import icon from "../image/icon.png";
import axios from "axios";
import useMessage from "antd/es/message/useMessage";

export function BasicLayout({ children }) {
    return (
        <Layout className="basic-layout">
            <Content>{children}</Content>
            <Footer className="footer">
                <Space direction="vertical">
                    <Link target="_blank" to="https://github.com/Okabe-Rintarou-0">
                        关于作者
                    </Link>
                    <div>电子书城 REINS 2024</div>
                </Space>
            </Footer>
        </Layout>
    );
}

const { Sider } = Layout;

export function PrivateLayout({ children }) {
    const [user, setUser] = useState(null);
    const [isConnected, setIsConnected] = useState(false);
    const [messageApi, contextHolder] = useMessage();
    const location = useLocation();
    const navigate = useNavigate();
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [passwordForm] = Form.useForm();
    const [loading, setLoading] = useState(true);
    const ws = useRef(null);

    // WebSocket 连接逻辑（添加更严格的重复连接检查）
    const connectWebSocket = useCallback((userId) => {
        if (!userId || ws.current || isConnected) {
            console.log("WebSocket 已连接或无效 userId，跳过");
            return;
        }

        const wsUrl = `ws://localhost:8082/transfer/${userId}`;
        ws.current = new WebSocket(wsUrl);

        ws.current.onopen = () => {
            console.log("WebSocket 连接开启");
            setIsConnected(true);
            messageApi.info("实时订单通知已连接");
        };

        ws.current.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                console.log(`用户${userId}收到 WebSocket 消息:`, data);
                if (data.type === "order_update") {
                    const statusMsg = data.status === "completed" ? "订单处理完成！" : "订单处理失败，请重试。";
                    messageApi[data.status === "completed" ? "success" : "error"](`${statusMsg} 订单 ID: ${data.orderId}`);
                    // 触发全局事件刷新订单列表
                    window.dispatchEvent(new CustomEvent('orderUpdated', { detail: data }));
                }
            } catch (error) {
                console.error("消息解析失败:", error);
                messageApi.error("收到无效通知");
            }
        };

        ws.current.onclose = (event) => {
            console.log("WebSocket 连接关闭", event.code, event.reason);
            setIsConnected(false);
            ws.current = null;  // 清空 ref
            // 无自动重连；仅手动或登出处理
        };

        ws.current.onerror = (error) => {
            console.error("WebSocket 错误:", error);
            setIsConnected(false);
            ws.current = null;
            messageApi.error("实时通知连接失败");
        };
    }, [messageApi, isConnected]);

    const disconnectWebSocket = useCallback(() => {
        if (ws.current) {
            console.log("手动断开 WebSocket");
            ws.current.close(1000, "用户登出");
            ws.current = null;
            setIsConnected(false);
        }
    }, []);

    const sendMessage = useCallback((message) => {
        if (ws.current && isConnected) {
            ws.current.send(JSON.stringify(message));
        } else {
            console.warn("WebSocket 未连接");
        }
    }, [isConnected]);

    useEffect(() => {
        const fetchUserData = async () => {
            const userId = localStorage.getItem("userId");
            if (!userId) {
                setLoading(false);
                navigate("/login", { replace: true });
                return;
            }

            try {
                const response = await axios.get(`${BASEURL}/users/id/${userId}`);
                console.log("API Response:", response.data);
                if (response.data.code === 200) {
                    const userData = response.data.data;
                    setUser({
                        id: userData.id,
                        username: userData.username,
                        email: userData.email,
                        avatar: userData.avatar,
                        balance: userData.balance,
                        tagLine: userData.tagLine,
                        role: userData.role,
                    });
                } else {
                    throw new Error("获取用户信息失败");
                }
            } catch (error) {
                messageApi.error("获取用户信息失败");
                localStorage.removeItem("userId");
                localStorage.removeItem("username");
                setUser(null);
                navigate("/login", { replace: true });
            } finally {
                setLoading(false);
            }
        };

        if (!user && loading) {
            fetchUserData();
        } else {
            setLoading(false);
        }
    }, [navigate, user, messageApi, loading]);

    // 优化：简化 useEffect，只在 user.id 出现时连接一次；无 cleanup（避免自动断开）
    useEffect(() => {
        if (user?.id && !isConnected) {
            connectWebSocket(user.id);
        }
    }, [user?.id]);  // 只依赖 user.id，登录时触发一次

    const handleChangePassword = async (values) => {
        try {
            const response = await axios.put(`${BASEURL}/users/${user?.id}/password`, {
                password: values.newPassword,
            });

            if (response.data.code === 200) {
                messageApi.success("密码修改成功");
                setShowPasswordModal(false);
                passwordForm.resetFields();
            } else {
                messageApi.error("密码修改失败：" + response.data.message);
            }
        } catch (error) {
            messageApi.error("密码修改失败：网络错误");
            console.error(error);
        }
    };

    const handleNavMenuClick = (e) => {
        if (e.key.startsWith("/")) {
            navigate(e.key);
        }
    };

    const handleDropMenuClick = async (e) => {
        if (e.key === "/logout") {
            try {
                await logout();
                localStorage.removeItem("userId");
                localStorage.removeItem("username");
                setUser(null);
                disconnectWebSocket();  // 仅在登出时断开
                navigate("/login", { replace: true });
            } catch (error) {
                console.error("登出失败:", error);
            }
        } else if (e.key === "password") {
            setShowPasswordModal(true);
        }
    };

    // 动态过滤菜单，仅在 role 为 ADMIN 时包含 /administrator
    const filteredMenuItems = siderMenuItems.filter(
        (item) =>
            !['/adminbook', '/adminorder', '/adminuser', '/statistics'].includes(item.key) ||
            user?.role === "ADMIN"
    );

    const selectedKey = filteredMenuItems.find((item) => item.key === location.pathname)?.key || "/";

    const dynamicDropMenuItems = [
        { key: "nickname", label: user?.username || "user", icon: <UserOutlined /> },
        { key: "password", label: "修改密码", icon: <UserOutlined /> },
        { key: "balance", label: `余额：${user?.balance || 0} 元`, icon: <UserOutlined /> },
        { key: "/logout", label: "登出", icon: <UserOutlined />, danger: true },
    ];

    if (loading || !user) {
        return null;
    }

    return (
        <Layout className="basic-layout">
            <Modal
                title="修改密码"
                open={showPasswordModal}
                onOk={() => passwordForm.submit()}
                onCancel={() => {
                    setShowPasswordModal(false);
                    passwordForm.resetFields();
                }}
                okText="确认"
                cancelText="取消"
            >
                <Form form={passwordForm} onFinish={handleChangePassword}>
                    <Form.Item
                        name="oldPassword"
                        label="旧密码"
                        rules={[{ required: true, message: "请输入旧密码" }]}
                    >
                        <Input.Password placeholder="请输入当前密码" />
                    </Form.Item>
                    <Form.Item
                        name="newPassword"
                        label="新密码"
                        rules={[
                            { required: true, message: "请输入新密码" },
                            { min: 6, message: "密码至少6位" },
                        ]}
                    >
                        <Input.Password placeholder="至少6位字符" />
                    </Form.Item>
                    <Form.Item
                        name="confirmPassword"
                        label="确认新密码"
                        dependencies={["newPassword"]}
                        rules={[
                            { required: true, message: "请确认新密码" },
                            ({ getFieldValue }) => ({
                                validator(_, value) {
                                    if (!value || getFieldValue("newPassword") === value) {
                                        return Promise.resolve();
                                    }
                                    return Promise.reject(new Error("两次输入的密码不一致"));
                                },
                            }),
                        ]}
                    >
                        <Input.Password placeholder="再次输入新密码" />
                    </Form.Item>
                </Form>
            </Modal>
            {contextHolder}
            <Sider className="sider">
                <div className="sider-user-section">
                    <Dropdown
                        menu={{
                            items: dynamicDropMenuItems,
                            onClick: handleDropMenuClick,
                        }}
                        trigger={["click"]}
                    >
                        <Button
                            shape="circle"
                            icon={<UserOutlined />}
                            size="large"
                            className="user-button"
                        />
                    </Dropdown>
                </div>
                <Menu
                    mode="inline"
                    selectedKeys={[selectedKey]}
                    className="sider-menu"
                    items={filteredMenuItems.map((item) => ({
                        key: item.key,
                        icon: item.icon,
                        label: <Link to={item.key}>{item.label}</Link>,
                    }))}
                    onClick={handleNavMenuClick}
                />
            </Sider>

            <Layout>
                <Header className="header">
                    <Link to="/home">
                        <h1>
                            <img src={icon} alt="Book Store Icon" className="header-icon" />
                            BOOK STORE
                        </h1>
                    </Link>
                </Header>

                <Content className="content">
                    <UserContext.Provider value={{
                        user,
                        setUser,
                        ws,
                        connectWebSocket,
                        disconnectWebSocket,
                        isConnected,
                        sendMessage,
                    }}>
                        {children}
                    </UserContext.Provider>
                </Content>

                <Footer className="footer">
                    <Space direction="vertical">
                        <Link target="_blank" to="https://github.com/Okabe-Rintarou-0">
                            关于作者
                        </Link>
                        <div>电子书城 REINS 2024</div>
                    </Space>
                </Footer>
            </Layout>
        </Layout>
    );
}