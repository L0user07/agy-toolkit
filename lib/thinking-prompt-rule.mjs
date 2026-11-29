import { existsSync, readFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { atomicWriteFile } from './atomic-fs.mjs';

// 规则文本吸收自 guuguo/antigravity-zh-launcher (MIT)，仅托管写入本插件自身 rules/AGENTS.md 的边界块内
export const NATIVE_THINKING_PROMPT_START = '<!-- agy-powertools:native-thinking-prompt:start -->';
export const NATIVE_THINKING_PROMPT_END = '<!-- agy-powertools:native-thinking-prompt:end -->';

const THINKING_PROMPT_BY_LANGUAGE = Object.freeze({
  'zh-CN': [
    '## 全流程使用中文（思考、过程与结果）',
    '',
    '- **思考与推理（Thinking / Reasoning）**：内部思考过程、推理链分析与方案规划（Plan）请尽量全程使用简体中文。',
    '- **过程与结果（Process & Output）**：所有面向用户的回复、文档产物（Artifacts）、工具步骤摘要（如 `toolSummary`）及子代理角色与任务描述均使用简体中文。',
    '- **技术准确性保留**：代码标识符、API 名称、命令行参数、文件路径、原始报错原文及必要的技术专有名词保持英文原样，不强行意译。'
  ].join('\n'),
  'zh-TW': [
    '## 全流程使用繁體中文（思考、過程與結果）',
    '',
    '請使用繁體中文（臺灣用語）撰寫計畫、可呈現的思考說明、工具步驟摘要、文件成果與最終回覆。除非使用者明確要求其他語言，否則持續使用繁體中文。保留程式識別字、API 名稱、指令、檔案路徑、原始錯誤訊息與必要的技術術語。'
  ].join('\n'),
  ja: [
    '## 日本語での思考と回答',
    '',
    '計画、提示可能な推論の要約、ツール操作の要約、成果物、最終回答には自然な日本語を使用してください。ユーザーが別の言語を明示的に指定した場合は、その指定を優先してください。コードの識別子、API 名、コマンド、ファイルパス、元のエラーメッセージ、必要な専門用語は変更しないでください。'
  ].join('\n'),
  ko: [
    '## 한국어 사고 및 응답 안내',
    '',
    '계획, 공개 가능한 추론 요약, 도구 작업 요약, 문서 결과물 및 최종 답변에는 자연스러운 한국어를 사용하세요. 사용자가 다른 언어를 명시적으로 요청하면 해당 요청을 우선하세요. 코드 식별자, API 이름, 명령어, 파일 경로, 원본 오류 메시지 및 필요한 전문 용어는 그대로 유지하세요.'
  ].join('\n'),
  de: [
    '## Deutsch fuer Denken und Antworten',
    '',
    'Verwende natuerliches Deutsch fuer Plaene, darstellbare Zusammenfassungen von Ueberlegungen, Werkzeugzusammenfassungen, Dokumente und abschliessende Antworten. Beachte ausdrucckliche Wuensche des Benutzers nach einer anderen Sprache. Behalte Codebezeichner, API-Namen, Befehle, Dateipfade, urspruengliche Fehlermeldungen und notwendige Fachbegriffe bei.'
  ].join('\n'),
  es: [
    '## Espanol para razonamiento y respuestas',
    '',
    'Usa un espanol natural en los planes, los resumenes de razonamiento que puedan mostrarse, los resumenes de herramientas, los documentos y las respuestas finales. Respeta las solicitudes explicitas del usuario de usar otro idioma. Conserva los identificadores de codigo, nombres de API, comandos, rutas, errores originales y terminos tecnicos necesarios.'
  ].join('\n'),
  fr: [
    '## Francais pour la reflexion et les reponses',
    '',
    'Utilisez un francais naturel pour les plans, les explications de raisonnement communicables, les resumes d outils, les documents et les reponses finales. Respectez toute demande explicite de l utilisateur pour une autre langue. Conservez les identifiants de code, noms d API, commandes, chemins, erreurs d origine et termes techniques necessaires.'
  ].join('\n'),
  'pt-BR': [
    '## Portugues (Brasil) para raciocinio e respostas',
    '',
    'Use portugues brasileiro natural nos planos, nos resumos de raciocinio que possam ser exibidos, nos resumos das ferramentas, nos documentos e nas respostas finais. Respeite pedidos explicitos do usuario para usar outro idioma. Preserve identificadores de codigo, nomes de API, comandos, caminhos, erros originais e termos tecnicos necessarios.'
  ].join('\n'),
  ru: [
    '## Русский язык для размышлений и ответов',
    '',
    'Используйте естественный русский язык для планов, допустимых к показу пояснений, сводок действий инструментов, документов и итоговых ответов. Учитывайте явные просьбы пользователя использовать другой язык. Сохраняйте идентификаторы кода, названия API, команды, пути, исходные сообщения об ошибках и необходимые технические термины.'
  ].join('\n'),
  vi: [
    '## Tieng Viet cho suy luan va phan hoi',
    '',
    'Su dung tieng Viet tu nhien cho ke hoach, tom tat suy luan hien thi duoc, tom tat thao tac cong cu, tai lieu va cau tra loi cuoi cung. Uu tien ngon ngu nguoi dung chi dinh ro rang. Giu nguyen dinh danh ma nguon, ten API, lenh, duong dan tep, thong bao loi goc va thuat ngu ky thuat can thiet.'
  ].join('\n'),
  tr: [
    '## Dusunme ve yanitlar icin Turkce',
    '',
    'Planlar, gosterilebilir akil yurutme ozetleri, arac ozetleri, belgeler ve nihai yanitlar icin dogal Turkce kullanin. Kullanici acikca baska bir dil isterse o tercihe uyun. Kod tanimlayicilarini, API adlarini, komutlari, dosya yollarini, ozgun hata iletilerini ve gerekli teknik terimleri koruyun.'
  ].join('\n')
});

function escapeRegExp(literal) {
  return literal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const MANAGED_BLOCK_RE = new RegExp(
  `\\n*${escapeRegExp(NATIVE_THINKING_PROMPT_START)}[\\s\\S]*?${escapeRegExp(NATIVE_THINKING_PROMPT_END)}\\n*`,
  'g'
);

export function getThinkingPromptSection(language) {
  if (typeof language !== 'string' || !Object.hasOwn(THINKING_PROMPT_BY_LANGUAGE, language)) {
    return null;
  }
  return THINKING_PROMPT_BY_LANGUAGE[language];
}

export function mergeThinkingPromptRule(existingContent, { enabled = false, language = 'zh-CN' } = {}) {
  const baseText = String(existingContent || '').replace(/\r\n/g, '\n');
  const strippedBase = baseText.replace(MANAGED_BLOCK_RE, '\n').trimEnd();
  const promptBody = enabled ? getThinkingPromptSection(language) : null;
  if (!promptBody) {
    return strippedBase ? `${strippedBase}\n` : '';
  }
  const managedBlock = `${NATIVE_THINKING_PROMPT_START}\n${promptBody}\n${NATIVE_THINKING_PROMPT_END}`;
  return strippedBase ? `${strippedBase}\n\n${managedBlock}\n` : `${managedBlock}\n`;
}

function resolvePluginRulePath(pluginDir, { allowSourceRepo = false } = {}) {
  if (typeof pluginDir !== 'string' || !pluginDir.trim()) return null;
  const resolvedRoot = resolve(pluginDir);
  if (!existsSync(join(resolvedRoot, 'plugin.json'))) return null;
  if (!allowSourceRepo && existsSync(join(resolvedRoot, '.git'))) return null;
  const ruleFilePath = resolve(resolvedRoot, 'rules', 'AGENTS.md');
  const relPath = relative(resolvedRoot, ruleFilePath);
  if (!relPath || relPath.startsWith('..') || isAbsolute(relPath)) return null;
  return ruleFilePath;
}

export function syncThinkingPromptRule({ pluginDir, enabled = true, nativeThinkingPrompt = false, language = 'zh-CN', allowSourceRepo = false } = {}) {
  const ruleFilePath = resolvePluginRulePath(pluginDir, { allowSourceRepo });
  if (!ruleFilePath) {
    return { changed: false, active: false, path: null, language };
  }
  const shouldActivate = Boolean(enabled && nativeThinkingPrompt && getThinkingPromptSection(language));
  const currentContent = existsSync(ruleFilePath) ? readFileSync(ruleFilePath, 'utf8') : '';
  const nextContent = mergeThinkingPromptRule(currentContent, { enabled: shouldActivate, language });
  if (nextContent === currentContent.replace(/\r\n/g, '\n')) {
    return { changed: false, active: shouldActivate, path: ruleFilePath, language };
  }
  atomicWriteFile(ruleFilePath, nextContent);
  return { changed: true, active: shouldActivate, path: ruleFilePath, language };
}
