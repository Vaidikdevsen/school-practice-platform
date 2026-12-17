-- Update status check constraint on public.doubts to allow active and resolved statuses
ALTER TABLE public.doubts DROP CONSTRAINT IF EXISTS doubts_status_check;
ALTER TABLE public.doubts ADD CONSTRAINT doubts_status_check 
    CHECK (status IN ('open', 'pending', 'answered', 'closed', 'resolved', 'discarded'));
