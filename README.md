# tour bee · Claude용 여행사 투어비

여행사가 Claude에 올린 일정표, 이미지, PDF, 또는 상품 설명을 상품 초안으로 저장하고 A4 한 장 일정·견적서로 엽니다. 상품 편집, 예약 등록, 모객과 수납 현황을 사용자의 컴퓨터에서 관리합니다.

## Claude Desktop으로 사용

[tour-bee-claude.mcpb 설치 파일 다운로드](downloads/tour-bee-claude.mcpb?raw=1)

1. Claude Desktop의 **설정 → 데스크톱 앱 → 확장 프로그램 관리 → 고급 설정 → 확장 프로그램 설치**에서 `tour-bee-claude.mcpb`를 선택합니다.
2. 채팅에 일정표를 첨부한 뒤 **“이 일정표를 투어비에 상품으로 저장해 줘”**라고 입력합니다.
3. Claude가 상품을 저장하고 견적서와 편집 화면 링크를 돌려줍니다. 견적서에서 인원을 조정하거나 **PDF 저장·인쇄**를 선택할 수 있습니다.

초안을 만든 시점에는 확인된 내용만 들어갑니다. 입금가·공급가는 원본 참고 가격으로 저장됩니다. 출발일, 정원, 소비자가를 확인할 수 없으면 미정으로 표시합니다. 같은 내용을 다시 저장하면 기존 초안을 엽니다.

## Claude Code로 사용

Node.js 22.13 이상을 사용합니다.

```bash
npm ci
npm run build
claude
```

이 디렉터리에서 Claude Code를 열고 프로젝트의 tour bee MCP 연결을 허용합니다. `.mcp.json`에 로컬 서버 설정이 있습니다. 텍스트 또는 Claude가 읽을 수 있는 일정 파일을 열고 첨부 자료를 투어비에 등록하도록 요청합니다. 최신의 Desktop 지원 및 Claude Code 설정은 공식 문서를 참고하세요.

- [Claude Desktop 확장 프로그램 설치](https://support.claude.com/en/articles/10949351-getting-started-with-local-mcp-servers-on-claude-desktop)
- [Claude Code MCP 설정](https://code.claude.com/docs/en/mcp)

## 브라우저에서 작업실 열기

Claude에게 “투어비 작업실 열어 줘”라고 하면 로컬 링크가 표시됩니다. Claude를 실행하지 않고 열려면 빌드한 다음 `npm start`를 실행하고 출력된 주소를 엽니다. 상품과 예약은 동일한 로컬 작업실에 저장됩니다.

- Windows 기본 저장 위치 `%LOCALAPPDATA%\Tourbi`
- macOS 기본 저장 위치 `~/Library/Application Support/Tourbi`
- Linux 기본 저장 위치 `~/.local/share/tourbi`

다른 위치를 쓰려면 시작 환경의 `TOURBI_DATA_DIR`을 지정합니다. 백업하려면 운영 작업을 마친 뒤 해당 폴더의 `workspace.json`을 복사합니다. 저장 중 앱이 강제 종료되고 잠금 오류가 계속되면 투어비를 실행 중인 모든 프로세스를 종료한 상태에서 `workspace.lock`만 제거합니다.

Claude가 첨부 자료를 읽고 분류한 상품 필드를 로컬 작업실로 보냅니다. 도구에서는 첨부 원본이나 여권을 받지 않습니다. 기존 ChatGPT 사이트의 실데이터는 이 프로그램에 포함되지 않습니다. 이 버전은 Claude Desktop 및 Claude Code의 로컬 MCP를 사용합니다. 외부 고객 예약 접수는 기존 웹 작업실에 있습니다.

## 개발과 설치 파일 빌드

```bash
npm run check
npm run build
npm test
npm run bundle
```

설치 파일은 `release/tour-bee-claude.mcpb`에 생성됩니다. 저장된 여행 자료를 커밋하려는 작업은 별도로 확인하세요.
