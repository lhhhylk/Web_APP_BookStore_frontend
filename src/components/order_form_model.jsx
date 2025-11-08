import { Button, Form, Input, InputNumber, Modal, Space, message } from "antd";
import { useEffect, useContext } from "react";
import axios from "axios";
import { BASEURL } from "../service/common";
import { UserContext } from "../lib/context";

const { TextArea } = Input;

export default function OrderFormModal({
                                           visible,
                                           onCancel,
                                           onSubmit,
                                           selectedItems,
                                           book,
                                           form,
                                       }) {
    const { user, isConnected } = useContext(UserContext);

    useEffect(() => {
        if (!visible) {
            form.resetFields();
        }
    }, [visible, form]);

    const handleSubmit = async (values) => {
        if (!user?.id) {
            message.error("请先登录");
            return;
        }
        try {
            let items = [];
            if (selectedItems && selectedItems.length > 0) {
                items = selectedItems.map((item) => ({
                    bookId: item.bookId,
                    number: item.number,
                }));
            } else if (book) {
                items = [{ bookId: book.id, number: values.quantity }];
            }

            if (items.length === 0) {
                message.error("没有可提交的订单项");
                return;
            }

            const orderDTO = {
                recipient: values.recipient,
                phone: values.phone,
                address: values.address,
                items,
            };

            message.loading("订单提交中...", 0);
            const response = await axios.post(`${BASEURL}/order/add`, orderDTO);
            if (response.data.code !== 200) {
                message.error("订单提交失败：" + response.data.message);
                return;
            }
            message.success("订单已提交，正在异步处理中...");
            message.info(isConnected ? "实时通知已启用，将推送处理结果" : "请稍后刷新订单列表查看结果");

            // 新增：提交后触发全局刷新事件（供 order.jsx 监听）
            setTimeout(() => {
                window.dispatchEvent(new CustomEvent('orderSubmitted'));
            }, 1000);

            onCancel();
            onSubmit(values);
        } catch (error) {
            message.error("网络错误，请稍后重试");
        }
    };

    // ... (其余不变)
    return (
        <Modal title="填写订单信息" open={visible} onCancel={onCancel} footer={null} width={600}>
            <Form
                form={form}
                layout="vertical"
                onFinish={handleSubmit}
                initialValues={{ quantity: 1 }}
            >
                <Form.Item
                    label="收货人"
                    name="recipient"
                    rules={[
                        { required: true, message: "请输入收货人姓名！" },
                        { max: 50, message: "收货人姓名不能超过50个字符！" },
                    ]}
                >
                    <Input placeholder="请输入收货人姓名" />
                </Form.Item>
                <Form.Item
                    label="联系电话"
                    name="phone"
                    rules={[
                        { required: true, message: "请输入联系电话！" },
                        {
                            pattern: /^[0-9]{10,15}$/,
                            message: "请输入有效的电话号码（10-15位数字）！",
                        },
                    ]}
                >
                    <Input placeholder="请输入联系电话" />
                </Form.Item>
                <Form.Item
                    label="收货地址"
                    name="address"
                    rules={[
                        { required: true, message: "请输入收货地址！" },
                        { max: 200, message: "收货地址不能超过200个字符！" },
                    ]}
                >
                    <TextArea rows={4} placeholder="请输入详细收货地址" />
                </Form.Item>
                {book && (
                    <Form.Item
                        label="购买数量"
                        name="quantity"
                        rules={[
                            { required: true, message: "请输入购买数量！" },
                            { type: "number", min: 1, message: "数量至少为1！" },
                        ]}
                    >
                        <InputNumber min={1} style={{ width: "100%" }} />
                    </Form.Item>
                )}
                <Form.Item>
                    <Space style={{ width: "100%", justifyContent: "flex-end" }}>
                        <Button onClick={onCancel}>取消</Button>
                        <Button type="primary" htmlType="submit">
                            提交订单
                        </Button>
                    </Space>
                </Form.Item>
            </Form>
        </Modal>
    );
}