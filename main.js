import { createApp } from "vue";
import App from "./src/App.vue";
import Art from "./src/Art.vue";
import Tags from "./src/Tags.vue";
import "./style.css";
createApp(App).component("Art", Art).component("Tags", Tags).mount("#app");
