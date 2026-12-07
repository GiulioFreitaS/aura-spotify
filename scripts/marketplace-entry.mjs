import stylesheet from "../Themes/AURA/user.css";
import "../Extensions/aura.js";

// Marketplace can fetch a cached stylesheet just before loading the current bundle.
const theme = document.querySelector("style.marketplaceUserCSS");
if (theme?.textContent.includes("--aura-theme:") && theme.textContent !== stylesheet) {
  theme.textContent = stylesheet;
}
