import { Injectable } from '@nestjs/common';
import { spawnSync } from 'child_process';
import path from 'path';
import { engineDir } from '@/common/path-utils';

@Injectable()
export class PythonService {
  private readonly pythonBin = path.join(engineDir, '.venv/bin/python');
  private readonly runnerScript = path.join(engineDir, 'runner.py');

  call<T>(action: string, data: unknown): T {
    const result = spawnSync(this.pythonBin, [this.runnerScript], {
      input: JSON.stringify({ action, data }),
      encoding: 'utf-8',
      cwd: engineDir,
      timeout: 120_000,
    });

    if (result.error) {
      throw new Error(`Python spawn error: ${result.error.message}`);
    }

    if (result.status !== 0) {
      const stderr = result.stderr?.trim() || 'unknown error';
      throw new Error(
        `Python process exited with code ${result.status}: ${stderr}`
      );
    }

    let parsed: {
      success: boolean;
      data?: T;
      error?: string;
    };

    try {
      parsed = JSON.parse(result.stdout);
    } catch {
      throw new Error(
        `Python returned invalid JSON: ${result.stdout?.slice(0, 200)}`
      );
    }

    if (!parsed.success) {
      throw new Error(parsed.error || 'Python error');
    }

    return parsed.data as T;
  }
}
