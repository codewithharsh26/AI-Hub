# AI Hub – Multi-Model AI Chat Platform

AI Hub is a web-based AI chat platform that integrates multiple AI providers into a single interface. Users can interact with different AI models through a clean, responsive, and user-friendly chat experience.

## Features

- Multi-model AI integration
- Gemini AI support
- OpenRouter integration
- Groq integration
- Switch between AI providers
- Real-time chat interface
- Chat history saved in browser
- Dark theme interface
- Markdown response rendering
- Backend API integration
- Request rate limiting
- Input validation and error handling

## Technologies Used

### Frontend
- React.js
- Vite
- JavaScript
- CSS
- React Markdown

### Backend
- Node.js
- Express.js
- Google GenAI SDK
- Express Rate Limit
- CORS

### AI Providers
- Google Gemini API
- OpenRouter API
- Groq API

## Project Structure

```text
ai-hub/
├── public/
├── src/
├── server/
│   └── server.js
├── index.html
├── package.json
├── vite.config.js
└── .gitignore
```

## Installation & Setup

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd ai-hub
```

### 2. Install Frontend Dependencies

```bash
npm install
```

### 3. Install Backend Dependencies

```bash
cd server
npm install
```

### 4. Configure Environment Variables

Create a `.env` file inside the `server` folder and add your own API keys:

```env
GEMINI_API_KEY=your_gemini_api_key
OPENROUTER_API_KEY=your_openrouter_api_key
GROQ_API_KEY=your_groq_api_key
PORT=3001
FRONTEND_URL=http://localhost:5173
```

Never share or upload your actual API keys.

### 5. Start Backend

From the `server` folder:

```bash
node server.js
```

### 6. Start Frontend

Open another terminal in the project root:

```bash
npm run dev
```

Open the local URL displayed by Vite.

## Security

- API keys are stored in backend environment variables.
- Environment files are excluded through `.gitignore`.
- Rate limiting helps reduce excessive API requests.
- Request validation is implemented on the backend.

## Future Scope

- User authentication
- More AI model integrations
- Improved chat management
- Cloud deployment
- Enhanced conversation features

## Author

**Harsh Kumar**

AI Hub – Multi-Model AI Chat Platform