export const N8N_COMPOSE = `# n8n Community. Nguồn: https://github.com/n8n-io/n8n
# Giấy phép Sustainable Use License, không phải MIT.
# Miễn phí khi tự chạy cho việc của mình. Không mở editor cho người ngoài sửa workflow.
# Cần Docker. Chạy: docker compose -f n8n-compose.yml up -d
# Mở: http://localhost:5678
# Bản đủ kèm trợ lý, theo tài liệu n8n: curl -fsSL https://get.n8n.io | sh

services:
  n8n:
    image: docker.io/n8nio/n8n:latest
    restart: unless-stopped
    ports:
      - "5678:5678"
    environment:
      GENERIC_TIMEZONE: Asia/Ho_Chi_Minh
      TZ: Asia/Ho_Chi_Minh
      N8N_HOST: localhost
      N8N_PORT: "5678"
      N8N_PROTOCOL: http
      WEBHOOK_URL: http://localhost:5678/
      N8N_SECURE_COOKIE: "false"
    volumes:
      - n8n_data:/home/node/.n8n

volumes:
  n8n_data:
`;

export const ACTIVEPIECES_COMPOSE = `# Activepieces Community. Nguồn: https://github.com/activepieces/activepieces
# Lõi MIT. Phần enterprise nằm riêng và không có trong lệnh này.
# Tag 0.92.3-hotfix.1 do dự án yêu cầu ngày 24/10/2026. Tag latest lúc đó chưa có bản vá Node.
# Kiểm tra tag mới hơn: https://github.com/activepieces/activepieces/releases
# Cần Docker. Chạy: docker compose -f activepieces-compose.yml up -d
# Mở: http://localhost:8080
# Nếu cổng 8080 bận, đổi thành 8081:80 và sửa AP_FRONTEND_URL.

services:
  activepieces:
    image: ghcr.io/activepieces/activepieces:0.92.3-hotfix.1
    restart: unless-stopped
    ports:
      - "8080:80"
    environment:
      AP_DB_TYPE: PGLITE
      AP_REDIS_TYPE: MEMORY
      AP_FRONTEND_URL: http://localhost:8080
    volumes:
      - activepieces_data:/root/.activepieces

volumes:
  activepieces_data:
`;
