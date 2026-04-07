import React, { useState } from 'react';
import { useUserStore } from '@/store/userStore';
import { AGENT_ACCESS_CODE } from '@/config/auth';
import styles from './LoginModal.module.css';

type Mode = 'customer' | 'agent' | 'admin';

export const LoginModal: React.FC = () => {
  const login = useUserStore((s) => s.login);
  const loginAdmin = useUserStore((s) => s.loginAdmin);
  const adminLoginError = useUserStore((s) => s.adminLoginError);

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<Mode>('customer');

  const switchMode = (m: Mode) => { setMode(m); setError(''); };

  const handleCustomerLogin = () => {
    const trimmed = name.trim();
    if (!trimmed) { setError('请输入您的姓名'); return; }
    login(trimmed, 'customer');
  };

  const handleAgentLogin = () => {
    const trimmed = name.trim();
    if (!trimmed) { setError('请输入您的姓名'); return; }
    if (code.trim() !== AGENT_ACCESS_CODE) {
      setError('访问码错误，请联系管理员获取');
      return;
    }
    login(trimmed, 'agent');
  };

  const handleAdminLogin = async () => {
    if (!email.trim() || !password) { setError('请输入邮箱和密码'); return; }
    setLoading(true);
    setError('');
    await loginAdmin(email.trim(), password);
    setLoading(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'Enter') return;
    if (mode === 'customer') handleCustomerLogin();
    else if (mode === 'agent') handleAgentLogin();
    else handleAdminLogin();
  };

  const displayError = error || (mode === 'admin' ? adminLoginError : '');

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <div className={styles.logo}>LED Screen Simulator</div>
        <p className={styles.subtitle}>异形屏拼接设计工具</p>

        <div className={styles.tabs}>
          <button
            className={`${styles.tab} ${mode === 'customer' ? styles.active : ''}`}
            onClick={() => switchMode('customer')}
          >
            直客使用
          </button>
          <button
            className={`${styles.tab} ${mode === 'agent' ? styles.active : ''}`}
            onClick={() => switchMode('agent')}
          >
            代理商登录
          </button>
          <button
            className={`${styles.tab} ${mode === 'admin' ? styles.active : ''}`}
            onClick={() => switchMode('admin')}
          >
            管理员
          </button>
        </div>

        <div className={styles.form}>
          {(mode === 'customer' || mode === 'agent') && (
            <input
              className={styles.input}
              type="text"
              placeholder="请输入您的姓名"
              value={name}
              onChange={(e) => { setName(e.target.value); setError(''); }}
              onKeyDown={handleKeyDown}
            />
          )}

          {mode === 'agent' && (
            <input
              className={styles.input}
              type="password"
              placeholder="请输入代理商访问码"
              value={code}
              onChange={(e) => { setCode(e.target.value); setError(''); }}
              onKeyDown={handleKeyDown}
            />
          )}

          {mode === 'admin' && (
            <>
              <input
                className={styles.input}
                type="email"
                placeholder="管理员邮箱"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError(''); }}
                onKeyDown={handleKeyDown}
              />
              <input
                className={styles.input}
                type="password"
                placeholder="密码"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(''); }}
                onKeyDown={handleKeyDown}
              />
            </>
          )}

          {displayError && <p className={styles.error}>{displayError}</p>}

          <button
            className={styles.btnPrimary}
            disabled={loading}
            onClick={
              mode === 'customer'
                ? handleCustomerLogin
                : mode === 'agent'
                ? handleAgentLogin
                : handleAdminLogin
            }
          >
            {loading ? '登录中...' : mode === 'customer' ? '进入设计工具' : '登录'}
          </button>
        </div>

        {mode === 'customer' && <p className={styles.hint}>直客模式仅展示形状与尺寸信息</p>}
        {mode === 'agent' && <p className={styles.hint}>代理商模式可查看点距、功耗等专业参数</p>}
        {mode === 'admin' && <p className={styles.hint}>管理员可编辑箱体库并同步至云端</p>}
      </div>
    </div>
  );
};
