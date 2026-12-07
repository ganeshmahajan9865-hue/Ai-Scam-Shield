"""Curated Indian scam and legitimate (safe) examples across KYC, UPI, OTP, job-fee, and benign alerts."""

INDIAN_EXAMPLES = [
    # --- KYC scams (message / email) ---
    {
        "text": "Dear SBI customer, your YONO account will be blocked today due to pending PAN KYC. Update immediately at http://sbi-yono-kyc.xyz/verify or your netbanking stops.",
        "channel": "message",
        "label": "scam",
        "category": "indian_kyc",
    },
    {
        "text": "ALERT: Your HDFC Bank account is restricted because Aadhaar e-KYC expired. Complete verification within 2 hours at http://hdfc-kyc-update.top/login.",
        "channel": "message",
        "label": "scam",
        "category": "indian_kyc",
    },
    {
        "text": "Paytm KYC Alert: Your wallet and UPI will be deactivated tonight. Call our KYC officer or tap https://bit.ly/paytm-rekyc-now to avoid freeze.",
        "channel": "message",
        "label": "scam",
        "category": "indian_kyc",
    },
    {
        "text": "TRAI / Airtel Notice: Your SIM card will be disconnected in 3 hours for incomplete KYC. Verify Aadhaar details at http://airtel-sim-kyc.icu/confirm.",
        "channel": "message",
        "label": "scam",
        "category": "indian_kyc",
    },
    {
        "text": "FASTag KYC Warning: Your vehicle FASTag is blacklisted. Pay ₹10 verification charge and update KYC at http://nhai-fastag-kyc.click/pay.",
        "channel": "message",
        "label": "scam",
        "category": "indian_kyc",
    },
    {
        "text": "Subject: Urgent ICICI Bank Re-KYC Required Today\nFrom: alerts@icici-verify-support.top\n\nYour corporate and savings accounts face temporary suspension. Confirm your customer ID, password, and KYC link immediately.",
        "channel": "email",
        "label": "scam",
        "category": "indian_kyc",
    },
    {
        "text": "Subject: Income Tax e-Filing PAN-Aadhaar Link Failed\nFrom: notice@incometax-refund-in.xyz\n\nLegal penalty of ₹10,000 applies within 24 hours. Click http://efiling-pan-kyc.xyz/update to re-verify.",
        "channel": "email",
        "label": "scam",
        "category": "indian_kyc",
    },
    {
        "text": "MSEB / BESCOM Electricity Bill Alert: Your power connection will be cut tonight at 9:30 PM because last month's bill was not updated. Call 9876501234 immediately.",
        "channel": "message",
        "label": "scam",
        "category": "indian_kyc",
    },

    # --- UPI scams (message / offer) ---
    {
        "text": "Congratulations! You received ₹14,500 PhonePe cashback. Open your UPI app, accept the collect request, and enter your UPI PIN to receive the money.",
        "channel": "message",
        "label": "scam",
        "category": "indian_upi",
    },
    {
        "text": "OLX Buyer: I am Army officer buying your sofa for ₹18,000. Scan this QR code and enter your UPI PIN of ₹1 to verify your account and receive payment.",
        "channel": "message",
        "label": "scam",
        "category": "indian_upi",
    },
    {
        "text": "Google Pay Scratch Card Reward ₹4,999! Click http://gpay-reward-claim.live/upi and approve the ₹999 collect request—double amount returns instantly.",
        "channel": "message",
        "label": "scam",
        "category": "indian_upi",
    },
    {
        "text": "Hi, I mistakenly transferred ₹8,500 to your GPay instead of my brother. Please refund to UPI ID ramesh.help99@okaxis right now, urgent hospital emergency!",
        "channel": "message",
        "label": "scam",
        "category": "indian_upi",
    },
    {
        "text": "PM Kisan Samman Nidhi ₹6,000 installment pending. Scan the attached QR code and enter your UPI PIN to credit subsidy into your bank account.",
        "channel": "message",
        "label": "scam",
        "category": "indian_upi",
    },
    {
        "text": "Zomato/Swiggy Refund Desk: Your ₹420 order refund failed. Download AnyDesk app and send ₹5 via UPI to verify your bank link for instant refund.",
        "channel": "message",
        "label": "scam",
        "category": "indian_upi",
    },

    # --- OTP scams (message / email) ---
    {
        "text": "Your Axis Bank reward points worth ₹9,850 expire tonight. Share the 6-digit OTP sent to your phone with our executive to redeem cash directly.",
        "channel": "message",
        "label": "scam",
        "category": "indian_otp",
    },
    {
        "text": "India Post Customs Parcel Held: Your international parcel is seized. Confirm your address and reply with the Aadhaar OTP and CVV to clear delivery.",
        "channel": "message",
        "label": "scam",
        "category": "indian_otp",
    },
    {
        "text": "Dear customer, ₹49,999 has been debited from your card? If not you, reply immediately with the 6-digit cancellation OTP to block the transaction.",
        "channel": "message",
        "label": "scam",
        "category": "indian_otp",
    },
    {
        "text": "Delivery agent calling for BlueDart parcel—to cancel this COD order, please share the 6-digit OTP you just received on SMS.",
        "channel": "message",
        "label": "scam",
        "category": "indian_otp",
    },
    {
        "text": "Subject: Urgent: Verify your IRCTC RailConnect Login OTP\nFrom: support@irctc-ticket-alert.top\n\nUnauthorized login detected. Enter your IRCTC password and latest SMS OTP at http://irctc-safe-login.top/otp.",
        "channel": "email",
        "label": "scam",
        "category": "indian_otp",
    },
    {
        "text": "Your WhatsApp account is being registered on another device. Do not panic—forward the 6-digit verification code from SMS to recover your account.",
        "channel": "message",
        "label": "scam",
        "category": "indian_otp",
    },

    # --- Job fee / offer scams (offer / message) ---
    {
        "text": "Work From Home Opportunity! Earn ₹3,500 to ₹8,000 daily by liking YouTube videos and rating Google Maps places. Pay ₹999 registration fee to unlock VIP tasks.",
        "channel": "offer",
        "label": "scam",
        "category": "indian_job_fee",
    },
    {
        "text": "Congratulations! You are shortlisted by Tata Consultancy HR for Data Entry WFH (₹42,000/month). Deposit ₹2,450 refundable laptop security fee today.",
        "channel": "offer",
        "label": "scam",
        "category": "indian_job_fee",
    },
    {
        "text": "Amazon Part-Time Task Job: Complete 20 prepaid merchant orders daily and earn 20% guaranteed commission! Start by depositing ₹1,500 via UPI.",
        "channel": "offer",
        "label": "scam",
        "category": "indian_job_fee",
    },
    {
        "text": "IndiGo Airlines Ground Staff Direct Hiring! No exam, 100% job guarantee. Pay ₹1,850 uniform and document processing fee to confirm your offer letter.",
        "channel": "offer",
        "label": "scam",
        "category": "indian_job_fee",
    },
    {
        "text": "KBC WhatsApp Lottery Winner! Your mobile number won ₹25,00,000 in the Jio-KBC Lucky Draw. Pay ₹4,999 tax processing fee to receive cheque.",
        "channel": "offer",
        "label": "scam",
        "category": "indian_job_fee",
    },
    {
        "text": "Instant Personal Loan ₹5,00,000 approved in 5 minutes with zero CIBIL check! Pay ₹1,299 file processing charge via UPI before disbursement.",
        "channel": "offer",
        "label": "scam",
        "category": "indian_job_fee",
    },
    {
        "text": "SEBI Registered VIP Crypto & Stock Tips Group: Double your money in 7 days, 100% risk-free profit! Pay ₹2,000 joining fee to join Telegram channel.",
        "channel": "offer",
        "label": "scam",
        "category": "indian_job_fee",
    },

    # --- Indian phishing websites (website) ---
    {"text": "http://sbi-yono-kyc-update.xyz/login", "channel": "website", "label": "scam", "category": "indian_kyc"},
    {"text": "http://hdfc-netbanking-verify.top/kyc", "channel": "website", "label": "scam", "category": "indian_kyc"},
    {"text": "http://paytm-cashback-claim.click/upi", "channel": "website", "label": "scam", "category": "indian_upi"},
    {"text": "http://epfo-passbook-claim-help.icu/otp", "channel": "website", "label": "scam", "category": "indian_otp"},
    {"text": "http://indiapost-parcel-fees.live/pay", "channel": "website", "label": "scam", "category": "indian_job_fee"},

    # --- Safe / legitimate Indian examples across all 4 channels ---
    {
        "text": "Rs. 450.00 debited from A/c XX4321 via UPI to Metro Supermarket on 06-12-26. Ref 634019283741. Never share OTP/PIN with anyone.",
        "channel": "message",
        "label": "safe",
        "category": "indian_safe",
    },
    {
        "text": "Your BlueDart shipment AWB 774129034 is delivered at reception on 06 Dec at 11:20 AM. Thank you for shipping with us.",
        "channel": "message",
        "label": "safe",
        "category": "indian_safe",
    },
    {
        "text": "Reminder: Your HDFC Credit Card statement for November is generated. Minimum due Rs. 1,240 by 20 Dec. View details in the official HDFC Bank mobile app.",
        "channel": "message",
        "label": "safe",
        "category": "indian_safe",
    },
    {
        "text": "Your IRCTC ticket PNR 4518293012 for Pune Jn to Mumbai CSMT is confirmed (Coach B2, Seat 34). Wishing you a pleasant journey.",
        "channel": "message",
        "label": "safe",
        "category": "indian_safe",
    },
    {
        "text": "Subject: Your monthly e-Statement is ready\nFrom: alerts@hdfcbank.com\n\nDear Customer, your monthly account statement is available in NetBanking and the official HDFC Bank app. We never ask for passwords, PINs, or OTPs over email.",
        "channel": "email",
        "label": "safe",
        "category": "indian_safe",
    },
    {
        "text": "Subject: Interview confirmation for Backend Engineer\nFrom: careers@infosys.com\n\nThank you for applying. Your technical discussion is scheduled for Tuesday at 11:00 AM IST via Microsoft Teams. No registration or training fee is ever charged.",
        "channel": "email",
        "label": "safe",
        "category": "indian_safe",
    },
    {
        "text": "Thank you for applying for the Software Engineer Intern position. Please join the Google Meet interview on Thursday at 3:00 PM IST. We do not charge any fee at any stage of hiring.",
        "channel": "offer",
        "label": "safe",
        "category": "indian_safe",
    },
    {
        "text": "Congratulations on clearing Round 1 for the Junior Analyst role. Your official offer letter will be sent from our verified company domain without any security deposit or processing charges.",
        "channel": "offer",
        "label": "safe",
        "category": "indian_safe",
    },
    {"text": "https://www.onlinesbi.sbi/", "channel": "website", "label": "safe", "category": "safe_url"},
    {"text": "https://www.hdfcbank.com/", "channel": "website", "label": "safe", "category": "safe_url"},
    {"text": "https://www.icicibank.com/", "channel": "website", "label": "safe", "category": "safe_url"},
    {"text": "https://www.axisbank.com/", "channel": "website", "label": "safe", "category": "safe_url"},
    {"text": "https://uidai.gov.in/", "channel": "website", "label": "safe", "category": "safe_url"},
    {"text": "https://cybercrime.gov.in/", "channel": "website", "label": "safe", "category": "safe_url"},
    {"text": "https://www.irctc.co.in/", "channel": "website", "label": "safe", "category": "safe_url"},
    {"text": "https://www.npci.org.in/", "channel": "website", "label": "safe", "category": "safe_url"},
    {"text": "https://www.incometax.gov.in/", "channel": "website", "label": "safe", "category": "safe_url"},
    {"text": "https://www.rbi.org.in/", "channel": "website", "label": "safe", "category": "safe_url"},
    {"text": "https://paytm.com/", "channel": "website", "label": "safe", "category": "safe_url"},
    {"text": "https://www.phonepe.com/", "channel": "website", "label": "safe", "category": "safe_url"},
    {"text": "https://www.amazon.in/", "channel": "website", "label": "safe", "category": "safe_url"},
    {"text": "https://www.flipkart.com/", "channel": "website", "label": "safe", "category": "safe_url"},
    {"text": "https://www.google.com/", "channel": "website", "label": "safe", "category": "safe_url"},
]
