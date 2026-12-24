import { createRoot } from "react-dom/client";
import { PopupApp } from "./PopupApp";
import "./style.css";

// popup.htmlの#rootへPopupAppを描画する、ポップアップの入口。
const root = document.getElementById("root");
if (!root) throw new Error("Popup root element is missing");
createRoot(root).render(<PopupApp />);
