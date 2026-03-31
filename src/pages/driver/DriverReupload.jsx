import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

const SPRING_HEAVY = { type: 'spring', stiffness: 300, damping: 28 };

const CONTAINER_VARIANTS = {
  hidden: { opacity: 0, scale: 0.95, y: 30 },
  visible: { opacity: 1, scale: 1, y: 0, transition: SPRING_HEAVY },
  exit: { opacity: 0, scale: 0.95, y: 20, transition: { duration: 0.2 } },
};

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
const ALLOWED_FILE_TYPES = '.jpg,.jpeg,.png,.pdf';

/* ─── Document Upload component ────────────────────────────────────────────── */
function DocUpload({ label, fileName, currentDocument, onSelect, error }) {
  const hasError = !!error;
  const inputId = `doc-upload-${label.toLowerCase().replace(/\s/g, '-')}`;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!ALLOWED_MIME_TYPES.includes(file.type)) {
        return;
      }
      onSelect(file.name, file);
    }
  };

  return (
    <motion.div
      className="flex flex-col gap-1.5"
      animate={hasError ? { x: [-4, 4, -4, 4, 0], transition: { duration: 0.35, ease: 'easeInOut' } } : {}}
    >
      <label className="font-sans text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30">
        {label}
      </label>
      <input
        type="file"
        id={inputId}
        accept={ALLOWED_FILE_TYPES}
        onChange={handleFileChange}
        className="hidden"
      />
      <motion.label
        htmlFor={inputId}
        className={`w-full bg-black border border-dashed rounded-md px-4 py-4 flex items-center gap-3 cursor-pointer transition-colors ${
          hasError
            ? 'border-[#8B0000]/50 shadow-[inset_0_0_6px_rgba(139,0,0,0.15)]'
            : 'border-white/15 hover:border-[#dfd0b8]/30'
        }`}
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        transition={SPRING_HEAVY}
      >
        <Upload className="w-4 h-4 text-white/25" strokeWidth={1.5} />
        <span className="font-sans text-xs text-white/40 tracking-wide truncate flex-1">
          {fileName || (currentDocument ? 'Click to replace existing document' : 'Tap to upload')}
        </span>
        {fileName && <CheckCircle className="w-3.5 h-3.5 text-[#2ecc71]/60" />}
        {!fileName && currentDocument && (
          <span className="text-[9px] text-white/25 uppercase tracking-wider">Existing</span>
        )}
      </motion.label>
      <span className="font-sans text-[9px] text-white/25 tracking-wide">
        Accepted formats: JPG, PNG, PDF
      </span>
      {error && (
        <span className="font-sans text-[10px] text-red-400/80">{error}</span>
      )}
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════════
   DriverReupload — Document reupload page for drivers
   ═══════════════════════════════════════════════════════════════════════════════ */
export default function DriverReupload() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [validating, setValidating] = useState(true);
  const [serverError, setServerError] = useState('');
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [driverData, setDriverData] = useState(null);
  const [documentFiles, setDocumentFiles] = useState({
    license: null,
    registration: null,
    insurance: null,
  });
  const [fileNames, setFileNames] = useState({
    license: '',
    registration: '',
    insurance: '',
  });

  // This route can exceed viewport height, so temporarily restore page scroll.
  useEffect(() => {
    const prevBodyOverflow = document.body.style.overflow;
    const prevBodyOverflowX = document.body.style.overflowX;
    const prevBodyOverflowY = document.body.style.overflowY;

    document.body.style.overflow = 'auto';
    document.body.style.overflowX = 'hidden';
    document.body.style.overflowY = 'auto';

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.overflowX = prevBodyOverflowX;
      document.body.style.overflowY = prevBodyOverflowY;
    };
  }, []);

  // Validate token on mount
  useEffect(() => {
    async function validateToken() {
      try {
        const res = await fetch(`/api/auth/driver-reupload/${token}`);
        const json = await res.json();

        if (!res.ok) {
          setServerError(json.message || 'Invalid or expired reupload link');
          setValidating(false);
          setLoading(false);
          return;
        }

        setDriverData(json.driver);
        setValidating(false);
        setLoading(false);
      } catch {
        setServerError('Network error — could not reach server');
        setValidating(false);
        setLoading(false);
      }
    }

    validateToken();
  }, [token]);

  const handleFileSelect = (docType, fileName, file) => {
    setFileNames((prev) => ({ ...prev, [docType]: fileName }));
    setDocumentFiles((prev) => ({ ...prev, [docType]: file }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    // Check if at least one new document is uploaded
    const hasNewDocument = Object.values(documentFiles).some((f) => f !== null);
    if (!hasNewDocument) {
      setServerError('Please upload at least one document');
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();

      if (documentFiles.license) {
        formData.append('license', documentFiles.license);
      }
      if (documentFiles.registration) {
        formData.append('registration', documentFiles.registration);
      }
      if (documentFiles.insurance) {
        formData.append('insurance', documentFiles.insurance);
      }

      const res = await fetch(`/api/auth/driver-reupload/${token}`, {
        method: 'PATCH',
        body: formData,
      });

      const json = await res.json();

      if (!res.ok) {
        setServerError(json.message || 'Failed to upload documents');
        setIsSubmitting(false);
        return;
      }

      setSuccess(true);
      setIsSubmitting(false);
    } catch {
      setServerError('Network error — could not reach server');
      setIsSubmitting(false);
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center p-4 bg-[#050505]">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <Loader2 className="w-8 h-8 text-[#C9A96E]/50 animate-spin" />
          <span className="text-white/40 text-sm">Validating your link...</span>
        </motion.div>
      </div>
    );
  }

  // Invalid token state
  if (!validating && !driverData) {
    return (
      <div className="min-h-screen w-full flex items-start sm:items-center justify-center p-4 py-6 bg-[#050505] relative overflow-x-hidden overflow-y-auto">
        <div
          className="absolute inset-0 z-0 pointer-events-none"
          style={{
            background: 'radial-gradient(circle at 50% 0%, rgba(200, 191, 176, 0.08) 0%, transparent 60%)'
          }}
        />

        <motion.div
          className="relative z-10 w-full rounded-2xl overflow-hidden"
          style={{
            maxWidth: '420px',
            background: 'rgba(12, 12, 12, 0.7)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 255, 255, 0.10)',
            boxShadow: '0 32px 80px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,255,255,0.03)',
          }}
          variants={CONTAINER_VARIANTS}
          initial="hidden"
          animate="visible"
        >
          <div className="px-6 py-10 text-center">
            <div className="w-16 h-16 rounded-full border border-red-500/30 bg-red-500/10 flex items-center justify-center mx-auto mb-6">
              <AlertCircle className="w-8 h-8 text-red-400" />
            </div>
            <h3 className="text-white text-xl mb-3 font-['Cormorant_Garamond',serif] italic tracking-tight">
              Link Expired or Invalid
            </h3>
            <p className="text-white/50 text-sm leading-relaxed mb-6">
              {serverError || 'This reupload link is no longer valid. Please contact support if you need to resubmit your documents.'}
            </p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-6 py-3 rounded-md bg-white/5 text-white/60 hover:bg-white/10 hover:text-white transition-all duration-300 text-xs font-semibold tracking-[0.15em] uppercase cursor-pointer border border-white/10"
            >
              Return Home
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex items-start sm:items-center justify-center p-4 py-6 bg-[#050505] relative overflow-x-hidden overflow-y-auto">
      {/* Background radial gradient */}
      <div
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          background: 'radial-gradient(circle at 50% 0%, rgba(200, 191, 176, 0.08) 0%, transparent 60%)'
        }}
      />

      <motion.div
        className="relative z-10 w-full rounded-2xl overflow-hidden"
        style={{
          maxWidth: '480px',
          background: 'rgba(12, 12, 12, 0.7)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 255, 255, 0.10)',
          boxShadow: '0 32px 80px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,255,255,0.03)',
        }}
        variants={CONTAINER_VARIANTS}
        initial="hidden"
        animate="visible"
        exit="exit"
      >
        <div className="px-6 py-10">
          <div className="text-center mb-8">
            <motion.span
              className="font-sans text-[10px] font-semibold tracking-[0.35em] uppercase text-[#f1c40f]/50"
              layout
            >
              DOCUMENTS NEED ATTENTION
            </motion.span>
            <motion.h2
              className="font-['Cormorant_Garamond',serif] text-3xl font-semibold italic tracking-tight text-[#E8E8E8] mt-2"
              layout
            >
              Reupload Documents
            </motion.h2>

            <motion.div
              className="mx-auto mt-4 h-px w-12"
              style={{
                background: 'linear-gradient(90deg, transparent, rgba(201,169,110,0.25) 50%, transparent)',
              }}
              layout
            />
          </div>

          <AnimatePresence mode="wait">
            {success ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-4"
              >
                <div className="w-16 h-16 rounded-full border border-[#2ecc71]/30 bg-[#2ecc71]/10 flex items-center justify-center mx-auto mb-6">
                  <CheckCircle className="w-8 h-8 text-[#2ecc71]" />
                </div>
                <h3 className="text-white text-xl mb-3 font-['Cormorant_Garamond',serif] italic tracking-tight">
                  Documents Submitted
                </h3>
                <p className="text-white/50 text-sm leading-relaxed mb-8 px-2">
                  Your documents have been uploaded successfully. Our team will review them and you'll receive an email with the next steps.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="w-full py-4 rounded-md bg-[#C9A96E]/10 text-[#C9A96E] hover:bg-[#C9A96E]/20 hover:text-white transition-all duration-300 text-xs font-semibold tracking-[0.15em] uppercase cursor-pointer border border-[#C9A96E]/30"
                >
                  Return Home
                </button>
              </motion.div>
            ) : (
              <motion.div key="form">
                {/* Driver info */}
                <div className="mb-6 p-4 rounded-lg bg-white/[0.02] border border-white/5">
                  <p className="text-white/60 text-sm">
                    Welcome back, <span className="text-white/90 font-medium">{driverData?.name}</span>
                  </p>
                  <p className="text-white/40 text-xs mt-1">{driverData?.email}</p>
                </div>

                {/* Reupload reason if provided */}
                {driverData?.reuploadReason && (
                  <div className="mb-6 p-4 rounded-lg bg-[#f1c40f]/5 border border-[#f1c40f]/20">
                    <p className="text-[#f1c40f]/60 text-[10px] font-semibold tracking-[0.2em] uppercase mb-2">
                      Admin Feedback
                    </p>
                    <p className="text-white/70 text-sm leading-relaxed">
                      {driverData.reuploadReason}
                    </p>
                  </div>
                )}

                {/* Server error */}
                {serverError && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-6 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-300"
                  >
                    {serverError}
                  </motion.div>
                )}

                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                  <p className="text-white/40 text-xs text-center leading-relaxed mb-2">
                    Please upload the updated documents below. You can upload one or more documents as needed.
                  </p>

                  <DocUpload
                    label="Driving License"
                    fileName={fileNames.license}
                    currentDocument={driverData?.documents?.license}
                    onSelect={(fname, file) => handleFileSelect('license', fname, file)}
                  />
                  <DocUpload
                    label="Vehicle Registration"
                    fileName={fileNames.registration}
                    currentDocument={driverData?.documents?.registration}
                    onSelect={(fname, file) => handleFileSelect('registration', fname, file)}
                  />
                  <DocUpload
                    label="Insurance Certificate"
                    fileName={fileNames.insurance}
                    currentDocument={driverData?.documents?.insurance}
                    onSelect={(fname, file) => handleFileSelect('insurance', fname, file)}
                  />

                  <div className="mt-4">
                    <motion.button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full py-4 rounded-md text-xs font-semibold tracking-[0.15em] uppercase cursor-pointer transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                      style={{
                        background: 'linear-gradient(135deg, #C9A96E 0%, #a8893d 100%)',
                        color: '#0a0a0a',
                        boxShadow: '0 4px 24px rgba(201,169,110,0.25)',
                      }}
                      whileHover={{ scale: isSubmitting ? 1 : 1.01 }}
                      whileTap={{ scale: isSubmitting ? 1 : 0.99 }}
                    >
                      {isSubmitting ? '[ UPLOADING... ]' : 'Submit Documents'}
                    </motion.button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
