import { BrowserRouter, Route, Routes } from "react-router-dom";

import LoginPage from "../page/login";
import HomePage from "../page/home";
import BookPage from "../page/book";
import CartPage from "../page/cart";
import OrderPage from "../page/order";
// import RankPage from "../page/rank";
// import ApiPage from "../page/api";
import ProfilePage from "../page/profile";
import AdminBookPage from "../page/adminbook";
import AdminOrderPage from "../page/adminorder";
import AdminUserPage from "../page/adminuser";
import Register from "../page/register";
import Statistics from "../page/statistics";
import StatisticsPage from "../page/statistics";
import ChatbotPage from "../page/chatbot";
// import OtherUserProfilePage from "../page/other_profile";
// import CoursePage from "../page/course";

export default function AppRouter() {
    return (
        <BrowserRouter>
            <Routes>
                <Route index element={<LoginPage />} />
                <Route path="/home" element={<HomePage />} />
                 <Route path="/book/:id" element={<BookPage />} />
                 <Route path="/cart" element={<CartPage />} />
                 <Route path="/order" element={<OrderPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/adminbook" element={<AdminBookPage />} />
                <Route path="/adminorder" element={<AdminOrderPage />} />
                <Route path="/adminuser" element={<AdminUserPage />} />
                <Route path="/register" element={<Register />} />
                <Route path="/statistics" element={<StatisticsPage />} />
                <Route path="/chatbot" element={<ChatbotPage />} />
                {/* <Route path="/rank" element={<RankPage />} /> */}
                {/* <Route path="/course" element={<CoursePage />} /> */}
                 <Route path="/profile" element={<ProfilePage />} />
                {/* <Route path="/profile/:id" element={<OtherUserProfilePage />} /> */}
                {/* <Route path="/api-docs" element={<ApiPage />} /> */}
                {/* <Route path="/*" element={<HomePage />} /> */}
            </Routes>
        </BrowserRouter>
    );
}