/**
 * 技能管理服务
 *
 * 负责技能的安装、存储（localStorage）、查询、删除。
 * 支持从 ZIP 包中解析 SKILL.md 文件。
 */
import JSZip from 'jszip';
import type { Skill } from '../types';

// ===== 常量 =====

const STORAGE_KEY = 'aicoding-skills';

// ===== 内部状态 =====

let skillsCache: Skill[] | null = null;

// ===== CRUD 操作 =====

/** 读取所有已安装的技能 */
export function getSkills(): Skill[] {
  if (skillsCache) return skillsCache;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    skillsCache = raw ? (JSON.parse(raw) as Skill[]) : [];
  } catch {
    skillsCache = [];
  }
  return skillsCache;
}

/** 保存技能列表到 localStorage */
function saveSkills(skills: Skill[]): void {
  skillsCache = skills;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(skills));
  } catch {
    // localStorage 满时静默失败
  }
}

/** 根据 ID 获取技能 */
export function getSkillById(id: string): Skill | undefined {
  return getSkills().find((s) => s.id === id);
}

/** 添加技能 */
export function addSkill(skill: Skill): void {
  const list = getSkills();
  list.push(skill);
  saveSkills(list);
}

/** 删除技能 */
export function deleteSkill(id: string): void {
  const list = getSkills().filter((s) => s.id !== id);
  saveSkills(list);
}

/** 清空所有技能 */
export function clearSkills(): void {
  saveSkills([]);
}

// ===== ZIP 解析 =====

/** 从 ZIP 中提取 SKILL.md，返回 null 表示未找到 */
async function extractSkillMdFromZip(zipFile: File): Promise<string | null> {
  const zip = await JSZip.loadAsync(zipFile);
  const files = Object.keys(zip.files);

  // 查找 SKILL.md（支持大小写）
  const skillMdFile = files.find(
    (name) => name.toLowerCase() === 'skill.md'
  );
  if (!skillMdFile) return null;

  const content = await zip.files[skillMdFile].async('text');
  return content;
}

/** 从文件中提取技能名称和描述（从 SKILL.md 的 YAML frontmatter 解析） */
function parseSkillMd(raw: string): {
  name: string;
  description: string;
  instructions: string;
} {
  const lines = raw.split('\n');
  let name = '未命名技能';
  let description = '';

  // 尝试解析 YAML frontmatter（--- 包围的区块）
  if (lines[0]?.trim() === '---') {
    const endIdx = lines.findIndex(
      (l, i) => i > 0 && l.trim() === '---'
    );
    if (endIdx > 0) {
      const frontmatter = lines.slice(1, endIdx).join('\n');
      // 提取 name
      const nameMatch = frontmatter.match(/^name\s*:\s*(.+)$/m);
      if (nameMatch) name = nameMatch[1].trim();
      // 提取 description
      const descMatch = frontmatter.match(/^description\s*:\s*(.+)$/m);
      if (descMatch) description = descMatch[1].trim();
      // instructions = frontmatter 之后的内容
      const instructionsLines = lines.slice(endIdx + 1);
      return {
        name,
        description,
        instructions: instructionsLines.join('\n').trim(),
      };
    }
  }

  // 无 frontmatter：全部内容作为 instructions
  return { name, description, instructions: raw.trim() };
}

/** 生成唯一 ID */
function generateId(): string {
  return `skill_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

// ===== 对外安装接口 =====

export interface InstallResult {
  success: boolean;
  skill?: Skill;
  error?: string;
}

/**
 * 从文件安装技能
 * 支持 .zip（包含 SKILL.md）和 .md 文件
 */
export async function installSkillFromFile(file: File): Promise<InstallResult> {
  const filename = file.name.toLowerCase();

  try {
    let rawContent: string | null = null;

    if (filename.endsWith('.zip')) {
      rawContent = await extractSkillMdFromZip(file);
      if (!rawContent) {
        return {
          success: false,
          error: 'ZIP 包中未找到 SKILL.md 文件',
        };
      }
    } else if (filename.endsWith('.md')) {
      rawContent = await file.text();
    } else {
      return {
        success: false,
        error: '仅支持 .zip 和 .md 文件格式',
      };
    }

    const parsed = parseSkillMd(rawContent);
    const skill: Skill = {
      id: generateId(),
      name: parsed.name,
      description: parsed.description,
      instructions: parsed.instructions,
      installedAt: Date.now(),
      filename: file.name,
    };

    // 检查同名技能是否已存在
    const existing = getSkills().find(
      (s) => s.name === skill.name
    );
    if (existing) {
      return {
        success: false,
        error: `技能「${skill.name}」已存在，请先删除再安装`,
      };
    }

    addSkill(skill);
    return { success: true, skill };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error
          ? `解析失败：${err.message}`
          : '未知错误',
    };
  }
}
