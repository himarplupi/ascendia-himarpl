import axios from "axios";

export const api = axios.create({
  baseURL:
    "https://raw.githubusercontent.com/himarplupi/assets-himarpl/main/www/data",
});
