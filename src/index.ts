import app from "./app/home.ts";
import "./logging.ts";

app.listen(8000, () => {
  console.log("Server started at http://localhost:8000");
});
