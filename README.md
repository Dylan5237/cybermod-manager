# CyberMod Manager

轻量级赛博朋克风格 Mod 管理器（Beta 版）

## 功能特性

- 🎮 自动扫描本地游戏（Steam / Epic / GOG / Xbox / 常见路径）
- 📦 安装 / 卸载 / 启用 / 禁用 Cyberpunk 2077 MOD
- 🔍 文件级冲突检测
- 🌐 一键汉化（测试版）
- 📥 下载队列管理
- ⚙️ 版本匹配检测（待完善）
- 🖥️ 赛博朋克 2077 视觉风格 UI
- 💾 绿色便携版，无需安装

## 技术栈

- Electron 30 + Vite 8 + React 19 + TypeScript
- Tailwind CSS v3
- lowdb（本地 JSON 数据库）

## 快速开始

### 开发模式

```bash
npm install
npm run dev
```

### 构建便携版

```bash
npm run build:win
```

构建产物：`release/CyberModManager-v0.1.0-portable.exe`

## 使用说明

1. 首次启动点击左侧「扫描游戏」，自动识别 Cyberpunk 2077 安装目录
2. 如果未识别，点击「手动添加游戏」选择游戏根目录
3. 在 Dashboard 点击「安装 MOD」选择 `.zip` / `.rar` / `.7z` 压缩包
4. 软件会自动分析文件类型并安装到正确位置：
   - `.archive` / `.xl` → `archive/pc/mod/`
   - `.reds` → `r6/scripts/`
   - `.yaml` → `r6/tweaks/`
   - `.dll` → `red4ext/plugins/[Name]/`
   - `.lua` (CET) → `bin/x64/plugins/cyber_engine_tweaks/mods/[Name]/`
   - REDmod → `mods/[Name]/`
5. 在 MOD 列表中可启用/禁用/卸载 MOD

## 注意事项

- 当前 Beta 版仅深度支持 Cyberpunk 2077
- 安装 MOD 前建议备份游戏存档
- 便携版数据默认存储在可执行文件所在目录的 `data/` 文件夹中
- 若目录无写入权限，数据会回退到 `%APPDATA%/CyberModManager/`

## 项目结构

```
src/
├── main/          # Electron 主进程
├── preload/       # 安全 IPC 桥接
└── renderer/      # React 前端界面
```

## 已知限制

- 一键汉化当前为占位实现，后续会接入真实翻译 API / 社区汉化包
- 版本匹配检测依赖 Mod 元数据，部分手动安装 MOD 可能无法识别
- 整合包自动化下载助手（Collection 助手）尚未实现，计划在正式版加入

## License

MIT
