import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  KeyRound, 
  Mail, 
  ShieldCheck, 
  AlertTriangle, 
  ArrowRight, 
  Eye, 
  EyeOff, 
  CheckCircle2, 
  RefreshCw, 
  Lock,
  Clock,
  UserCheck
} from 'lucide-react';
import { UsuarioSTF } from '../../services/authService';
import { 
  requestPasswordRecoveryOtp, 
  executePasswordReset,
  maskUserEmail
} from '../../services/securityAuthService';

interface RecuperarPasswordModalProps {
  initialUserId?: string;
  initialUser?: UsuarioSTF | null;
  onClose: () => void;
  onSuccessReset: (userId: string) => void;
}

export const RecuperarPasswordModal: React.FC<RecuperarPasswordModalProps> = ({
  initialUserId = '',
  initialUser = null,
  onClose,
  onSuccessReset
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [userId, setUserId] = useState(initialUserId || initialUser?.id || '');
  const [maskedEmail, setMaskedEmail] = useState(initialUser?.email ? maskUserEmail(initialUser.email) : '');
  
  // Paso 2: OTP y nueva contraseña
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Estados de proceso y feedback
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Cuenta regresiva de reenvío de código (60 segundos)
  const [resendCooldown, setResendCooldown] = useState(0);

  const otpInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (resendCooldown > 0) {
      timer = setTimeout(() => setResendCooldown(c => c - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (step === 2) {
      setTimeout(() => otpInputRef.current?.focus(), 250);
    }
  }, [step]);

  // Paso 1: Enviar Código OTP
  const handleRequestOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!userId.trim()) {
      setErrorMessage('Por favor ingresa tu ID o documento de usuario.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    try {
      const result = await requestPasswordRecoveryOtp(userId);
      if (result.success) {
        if (result.maskedEmail) setMaskedEmail(result.maskedEmail);
        setStep(2);
        setResendCooldown(60);
      } else {
        setErrorMessage(result.message);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Error al comunicarse con el servidor de correo.');
    } finally {
      setIsLoading(false);
    }
  };

  // Paso 2: Ejecutar cambio de contraseña
  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanOtp = otpCode.trim().replace(/\D/g, '');
    const cleanPass = newPassword.trim();
    const cleanConfirm = confirmPassword.trim();

    if (cleanOtp.length !== 6) {
      setErrorMessage('El código de seguridad debe tener exactamente 6 dígitos.');
      return;
    }

    if (cleanPass.length < 6) {
      setErrorMessage('La nueva contraseña debe tener como mínimo 6 caracteres.');
      return;
    }

    if (cleanPass !== cleanConfirm) {
      setErrorMessage('Las contraseñas no coinciden. Verifícalas cuidadosamente.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    try {
      const result = await executePasswordReset(userId, cleanOtp, cleanPass);
      if (result.success) {
        setSuccessMessage(result.message);
        setStep(3);
        setTimeout(() => {
          onSuccessReset(userId);
        }, 2200);
      } else {
        setErrorMessage(result.message);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Error al guardar la nueva contraseña.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-300 select-none"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[430px] bg-black/65 backdrop-blur-2xl backdrop-saturate-150 border border-white/20 hover:border-amber-500/40 rounded-[32px] sm:rounded-[38px] p-6 sm:p-8 shadow-[0_25px_70px_rgba(0,0,0,0.9),inset_0_1px_1px_rgba(255,255,255,0.25)] text-white overflow-hidden group transition-colors duration-500"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Inner Hairline Tech Border */}
        <div className="absolute inset-2 sm:inset-2.5 rounded-[26px] sm:rounded-[32px] border border-white/10 pointer-events-none" />

        {/* Futuristic Glass Corner Bracket - Top-Left */}
        <div className="absolute top-3.5 left-3.5 sm:top-4 sm:left-4 w-11 h-11 sm:w-12 sm:h-12 rounded-tl-[20px] rounded-br-[16px] rounded-tr-sm rounded-bl-sm border border-white/25 bg-white/[0.05] backdrop-blur-md shadow-[inset_0_1px_2px_rgba(255,255,255,0.25)] pointer-events-none overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-transparent" />
        </div>

        {/* Futuristic Glass Corner Bracket - Bottom-Right */}
        <div className="absolute bottom-3.5 right-3.5 sm:bottom-4 sm:right-4 w-11 h-11 sm:w-12 sm:h-12 rounded-br-[20px] rounded-tl-[16px] rounded-tr-sm rounded-bl-sm border border-white/25 bg-white/[0.05] backdrop-blur-md shadow-[inset_0_1px_2px_rgba(255,255,255,0.25)] pointer-events-none overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-tl from-white/20 via-transparent to-transparent" />
        </div>

        {/* Ambient Holographic Light Glows (Idénticos al LoginScreen) */}
        <div className="absolute -top-16 -right-16 w-40 h-40 bg-amber-500/15 rounded-full blur-3xl pointer-events-none group-hover:bg-amber-500/25 transition duration-700" />
        <div className="absolute -bottom-16 -left-16 w-36 h-36 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none group-hover:bg-cyan-500/20 transition duration-700" />

        {/* Top Tech Laser Accent Line */}
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-amber-400 to-transparent opacity-80" />

        {/* Botón Cerrar */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 sm:top-5 sm:right-5 w-8 h-8 rounded-full bg-white/[0.08] hover:bg-white/[0.18] border border-white/20 text-zinc-300 hover:text-white flex items-center justify-center transition cursor-pointer z-20"
          title="Cerrar"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Encabezado estilo Terminal STF */}
        <div className="text-center space-y-2 mb-6 relative z-10 pt-1">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/[0.06] border border-white/15 text-amber-300 text-[10px] font-mono font-bold uppercase tracking-wider shadow-sm backdrop-blur-md">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse shadow-[0_0_8px_rgba(245,158,11,0.8)]" />
            <span>
              {step === 1 && 'RECUPERACIÓN DE ACCESO'}
              {step === 2 && 'VERIFICACIÓN OTP SEGURA'}
              {step === 3 && 'CREDENCIAL ACTUALIZADA'}
            </span>
          </div>

          <h3 className="text-xl sm:text-2xl stf-studio-f-font py-0.5 select-none tracking-wide text-white drop-shadow-sm uppercase">
            {step === 1 && 'RECUPERAR CLAVE'}
            {step === 2 && 'VALIDAR CÓDIGO'}
            {step === 3 && '¡CLAVE LISTA!'}
          </h3>

          <p className="text-xs text-zinc-300/80 font-medium px-2">
            {step === 1 && 'Ingrese su documento para recibir el código de seguridad en su correo corporativo'}
            {step === 2 && `Ingrese el código de 6 dígitos enviado a ${maskedEmail || 'su correo'}`}
            {step === 3 && 'Su cuenta ha sido desbloqueada y la nueva contraseña fue guardada'}
          </p>
        </div>

        {/* Alertas de error */}
        {errorMessage && (
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-950/80 border border-rose-500 text-rose-200 text-xs flex items-start gap-2 font-medium shadow-md backdrop-blur-md relative z-10 animate-in fade-in">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* PASO 1: Ingreso de Usuario */}
        {step === 1 && (
          <form onSubmit={handleRequestOtp} className="space-y-5 relative z-10">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[10.5px] font-mono font-bold uppercase tracking-wider text-zinc-300">
                <label className="flex items-center gap-1.5 text-zinc-300">
                  <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                  <span>ID O DOCUMENTO DE USUARIO</span>
                </label>
                <span className="text-[9px] text-amber-400/90 font-mono bg-amber-950/40 border border-amber-500/30 px-2 py-0.5 rounded-full backdrop-blur-sm">
                  AUTORIZADO STF
                </span>
              </div>

              <div className="relative flex items-center bg-white/[0.04] hover:bg-white/[0.06] border border-white/15 focus-within:border-white/40 focus-within:bg-white/[0.08] focus-within:ring-2 focus-within:ring-white/10 rounded-2xl transition duration-200 shadow-[inset_0_2px_4px_rgba(0,0,0,0.25)] group/input backdrop-blur-md">
                <UserCheck className="w-4 h-4 text-zinc-400 group-focus-within/input:text-amber-400 transition ml-4 shrink-0" />
                <input
                  type="text"
                  value={userId}
                  onChange={(e) => {
                    setUserId(e.target.value);
                    setErrorMessage('');
                  }}
                  placeholder="Ej. ediaz ó 1073524622"
                  className="w-full bg-transparent px-3.5 py-3.5 text-sm text-white placeholder-zinc-500 font-mono font-bold focus:outline-none"
                  autoFocus
                />
                {userId && (
                  <button
                    type="button"
                    onClick={() => {
                      setUserId('');
                      setErrorMessage('');
                    }}
                    className="mr-3 p-1.5 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition cursor-pointer"
                    title="Limpiar campo"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || !userId.trim()}
              className="relative overflow-hidden group/btn w-full bg-white hover:bg-zinc-100 text-zinc-950 py-3.5 sm:py-4 px-6 rounded-2xl font-black uppercase text-xs tracking-wider transition-all duration-300 ease-out flex items-center justify-center gap-2 cursor-pointer shadow-[0_10px_25px_rgba(255,255,255,0.18)] hover:shadow-[0_18px_40px_rgba(255,255,255,0.32)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] font-mono disabled:opacity-45 disabled:hover:translate-y-0"
            >
              <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-black/10 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-700 pointer-events-none" />
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-zinc-950" />
                  <span className="font-extrabold">ENVIANDO CÓDIGO...</span>
                </>
              ) : (
                <>
                  <Mail className="w-4 h-4 text-zinc-950" />
                  <span className="font-extrabold">ENVIAR CÓDIGO DE RECUPERACIÓN</span>
                  <ArrowRight className="w-4 h-4 text-zinc-950 group-hover/btn:translate-x-1 transition-transform duration-200" />
                </>
              )}
            </button>
          </form>
        )}

        {/* PASO 2: OTP y Nueva Contraseña */}
        {step === 2 && (
          <form onSubmit={handleResetSubmit} className="space-y-4 relative z-10">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10.5px] font-mono font-bold uppercase tracking-wider text-zinc-300">
                <label className="flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                  <span>CÓDIGO DE 6 DÍGITOS</span>
                </label>
                <span className="text-[10px] text-amber-300/90 flex items-center gap-1 font-mono bg-amber-950/40 border border-amber-500/30 px-2 py-0.5 rounded-full">
                  <Clock className="w-3 h-3 text-amber-400" />
                  <span>15 min</span>
                </span>
              </div>
              <input
                ref={otpInputRef}
                type="text"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                className="w-full px-4 py-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.06] border border-white/15 text-amber-300 font-mono text-center text-xl tracking-[0.35em] font-black placeholder-zinc-600 focus:outline-none focus:border-white/40 focus:bg-white/[0.08] focus:ring-2 focus:ring-white/10 transition backdrop-blur-md"
              />
            </div>

            {/* Nueva Contraseña */}
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-[10.5px] font-mono font-bold text-zinc-300 uppercase tracking-wider">
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                <span>NUEVA CONTRASEÑA</span>
              </label>
              <div className="relative flex items-center bg-white/[0.04] hover:bg-white/[0.06] border border-white/15 focus-within:border-white/40 focus-within:bg-white/[0.08] focus-within:ring-2 focus-within:ring-white/10 rounded-2xl transition backdrop-blur-md">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full bg-transparent pl-4 pr-10 py-3 text-white placeholder-zinc-500 text-sm font-mono font-bold focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 text-zinc-400 hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Confirmar Nueva Contraseña */}
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-[10.5px] font-mono font-bold text-zinc-300 uppercase tracking-wider">
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                <span>CONFIRMAR CONTRASEÑA</span>
              </label>
              <div className="relative flex items-center bg-white/[0.04] hover:bg-white/[0.06] border border-white/15 focus-within:border-white/40 focus-within:bg-white/[0.08] focus-within:ring-2 focus-within:ring-white/10 rounded-2xl transition backdrop-blur-md">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repita la nueva contraseña"
                  className="w-full bg-transparent pl-4 pr-10 py-3 text-white placeholder-zinc-500 text-sm font-mono font-bold focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 text-zinc-400 hover:text-white cursor-pointer"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || otpCode.length !== 6 || newPassword.length < 6 || confirmPassword.length < 6}
              className="relative overflow-hidden group/btn w-full bg-white hover:bg-zinc-100 text-zinc-950 py-3.5 px-6 rounded-2xl font-black uppercase text-xs tracking-wider transition-all duration-300 ease-out flex items-center justify-center gap-2 cursor-pointer shadow-[0_10px_25px_rgba(255,255,255,0.18)] hover:shadow-[0_18px_40px_rgba(255,255,255,0.32)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] font-mono disabled:opacity-45 disabled:hover:translate-y-0"
            >
              <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-black/10 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-700 pointer-events-none" />
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-zinc-950" />
                  <span className="font-extrabold">VALIDANDO Y GUARDANDO...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-zinc-950" />
                  <span className="font-extrabold">GUARDAR Y DESBLOQUEAR</span>
                  <ArrowRight className="w-4 h-4 text-zinc-950 group-hover/btn:translate-x-1 transition-transform duration-200" />
                </>
              )}
            </button>

            {/* Reenviar código */}
            <div className="text-center pt-0.5">
              <button
                type="button"
                disabled={resendCooldown > 0 || isLoading}
                onClick={handleRequestOtp}
                className="text-[11px] font-mono text-zinc-400 hover:text-amber-300 hover:underline disabled:opacity-50 disabled:no-underline cursor-pointer transition"
              >
                {resendCooldown > 0
                  ? `Reenviar código en ${resendCooldown}s`
                  : '¿No recibiste el código? Reenviar correo'}
              </button>
            </div>
          </form>
        )}

        {/* PASO 3: Éxito */}
        {step === 3 && (
          <div className="text-center py-6 space-y-4 animate-in zoom-in-95 duration-300 relative z-10">
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-400 flex items-center justify-center shadow-[0_0_25px_rgba(16,185,129,0.25)]">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <p className="text-sm font-bold text-emerald-300">
              {successMessage || '¡Contraseña actualizada exitosamente!'}
            </p>
            <p className="text-xs text-zinc-400 font-mono">
              Redirigiendo automáticamente a inicio de sesión...
            </p>
          </div>
        )}

        {/* Bottom Security Info (Idéntico al LoginScreen) */}
        <div className="mt-5 pt-3 border-t border-white/10 flex items-center justify-between text-[10px] font-mono text-zinc-400 relative z-10">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>CONEXIÓN SEGURA ENCRIPTADA (TLS)</span>
          </span>
          <span className="text-zinc-300 font-bold">STF v2.7</span>
        </div>
      </div>
    </div>
  );
};
