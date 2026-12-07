import path from 'path';

export const serverRoot = process.cwd();

export const engineDir = process.env.ENGINE_DIR
  ? path.resolve(process.env.ENGINE_DIR)
  : path.resolve(serverRoot, '../engine');

export const proposalExportsDir = path.join(engineDir, 'proposal_exports');
export const proposalTemplatesDir = path.join(engineDir, 'proposal_templates');
