'use client';
import { apiUrl } from '@/lib/api';
import React from 'react';
import { useRouter } from 'next/navigation';
import FlowShell from '../../shared/FlowShell';
import { useFlowVariants } from '../../shared/useFlowVariants';
import { MenuData, GuestTier, PolicyFile, SampleMediaFile, FoodItem } from '../../shared/types';
import CatererStep1EventAndCrew from './Step1EventAndCrew';
import CatererStep2ProductsAndPricing from './Step2ProductsAndPricing';
import CatererStep3PoliciesAndCharges from './Step3PoliciesAndCharges';
import CatererStep4SampleAndMedia from './Step4SampleAndMedia';
import { AddonModal, Addon } from '../../components/AddonModal';
import { uploadAuthHeaders } from "@/lib/uploadAuth";

const FLOW_CONFIG = { vendorName: 'Caterer', steps: ['Package basics', 'Package Items', 'Policies and Charges', 'Sample and Media'] };
const VENUE_NEEDS_OPTIONS = ['Prep & pantry area', 'Dining floor space', 'Rest area', 'Hand-wash station space', 'Water supply', 'Buffet layout space', 'Live-counter setup point', 'Refrigeration access', 'Power for chafing & warmers', 'Dish-wash & garbage disposal area'];

export default function CatererFlow({ onExitFlow }: { onExitFlow?: () => void }) {
    const router = useRouter();
    const variants = useFlowVariants();
    const [step, setStep] = React.useState(1);
    const [isGlobalLoading, setIsGlobalLoading] = React.useState(true);

    // Step 1
    const [packageName, setPackageName] = React.useState('');
    const [eventCategories, setEventCategories] = React.useState('');
    const [minDuration, setMinDuration] = React.useState('');
    const [maxDuration, setMaxDuration] = React.useState('');
    const [setupDuration, setSetupDuration] = React.useState('');
    const [minCrewSize, setMinCrewSize] = React.useState('');
    const [maxCrewSize, setMaxCrewSize] = React.useState('');
    const [minCapacity, setMinCapacity] = React.useState('');
    const [maxCapacity, setMaxCapacity] = React.useState('');
    const [tastingSession, setTastingSession] = React.useState('Yes');
    const [tastingSessionCost, setTastingSessionCost] = React.useState('');
    const [venueNeeds, setVenueNeeds] = React.useState<string[]>(['Power']);
    const [venueRequest, setVenueRequest] = React.useState('');
    const toggleVenueNeed = (need: string) => setVenueNeeds(prev => prev.includes(need) ? prev.filter(n => n !== need) : [...prev, need]);


    // Step 2
    const [menus, setMenus] = React.useState<MenuData[]>([]);
    const [activeMenuDropdown, setActiveMenuDropdown] = React.useState<string | null>(null);
    const toggleMenuExpand = (id: string) => setMenus(prev => prev.map(m => m.id === id ? { ...m, isExpanded: !m.isExpanded } : m));
    const deleteMenu = (id: string) => { setMenus(prev => prev.filter(m => m.id !== id)); setActiveMenuDropdown(null); };
    const handleAddMenu = (selectedCategories: string[] = [], mealType: string = 'Breakfast') => {
        const newId = Math.random().toString(36).substring(7);
        const initialInventory: Record<string, FoodItem[]> = {};
        
        // Use default categories if none provided (for safety/backward compatibility)
        const categoriesToUse = selectedCategories.length > 0 ? selectedCategories : [
            'Salads', 'Breads', 'Rice', 'Starters', 'Main Course', 
            'Dessert', 'Beverages', 'Desserts', 'Chats', 'Miscellaneous', 'Drinks'
        ];
        
        categoriesToUse.forEach(cat => {
            initialInventory[cat] = [];
        });

        setMenus(prev => [...prev, {
            id: newId,
            name: `Menu ${prev.length + 1}`,
            type: mealType,
            serviceStyles: ['Buffet'],
            inventory: initialInventory,
            priceModel: '',
            billingUnit: 'Per Plate',
            isExpanded: true
        }]);
        setActiveMenuDropdown(newId);
    };

    // Step 2 crockery & addOns states
    const [crockeryIncluded, setCrockeryIncluded] = React.useState(true);
    const [crockeryDisposable, setCrockeryDisposable] = React.useState(false);
    const [crockeryBoneChina, setCrockeryBoneChina] = React.useState(false);
    const [crockeryType, setCrockeryType] = React.useState('');
    const [minMealsPreference, setMinMealsPreference] = React.useState<number | null>(null);
    const [addons, setAddons] = React.useState<Addon[]>([]);
    const [includedText, setIncludedText] = React.useState('');
    const [notIncludedText, setNotIncludedText] = React.useState('');
    const [isAddonModalOpen, setIsAddonModalOpen] = React.useState(false);
    const [editingAddon, setEditingAddon] = React.useState<Addon | null>(null);

    const handleOpenAddonForm = () => {
        setEditingAddon(null);
        setIsAddonModalOpen(true);
    };

    const handleEditAddon = (addon: Addon) => {
        setEditingAddon(addon);
        setIsAddonModalOpen(true);
    };

    const handleSaveAddon = (savedAddon: Addon) => {
        setAddons((prev) => {
            const exists = prev.some((a) => a.id === savedAddon.id);
            if (exists) {
                return prev.map((a) => (a.id === savedAddon.id ? savedAddon : a));
            }
            return [...prev, savedAddon];
        });
        setIsAddonModalOpen(false);
    };

    // Step 3
    const [teamEquipmentPrice, setTeamEquipmentPrice] = React.useState('');
    const [teamEquipmentUnit, setTeamEquipmentUnit] = React.useState('Per hour');
    const [overtimePrice, setOvertimePrice] = React.useState('');
    const [lastMinuteChargesDescription, setLastMinuteChargesDescription] = React.useState('');
    const lastMinuteInputRef = React.useRef<HTMLInputElement>(null);
    const [guestTiers, setGuestTiers] = React.useState<GuestTier[]>([{ range: 'Upto 50', price: '4000' }, { range: 'Upto 100', price: '4000' }, { range: 'Upto 200', price: '4000' }]);
    const addGuestTierOption = () => setGuestTiers(prev => [...prev, { range: 'Upto X', price: '' }]);
    const updateGuestTier = (i: number, f: 'range' | 'price', v: string) => setGuestTiers(prev => prev.map((t, idx) => idx === i ? { ...t, [f]: v } : t));
    const removeGuestTier = (i: number) => setGuestTiers(prev => prev.filter((_, idx) => idx !== i));
    const [gstInclusive, setGstInclusive] = React.useState(false);
    const [gstRatePercent, setGstRatePercent] = React.useState("");
    const [isDynamicPricingEnabled, setIsDynamicPricingEnabled] = React.useState(false);
    const [weekendPricing, setWeekendPricing] = React.useState(true);
    const [weekendIncreaseType, setWeekendIncreaseType] = React.useState('Fixed Price');
    const [weekendValue, setWeekendValue] = React.useState('');
    const [weekendDays, setWeekendDays] = React.useState<string[]>(['Saturday', 'Sunday']);
    const [weekendSeason, setWeekendSeason] = React.useState(true);
    const [seasonIncreaseType, setSeasonIncreaseType] = React.useState('Fixed Price');
    const [seasonValue, setSeasonValue] = React.useState('');
    const [festivalPricing, setFestivalPricing] = React.useState(true);
    const [festivalIncreaseType, setFestivalIncreaseType] = React.useState('Fixed Price');
    const [festivalValue, setFestivalValue] = React.useState('');
    const [selectedFestivals, setSelectedFestivals] = React.useState<string[]>(['Diwali', 'New Year']);
    const [availableFestivals, setAvailableFestivals] = React.useState<string[]>(['Diwali', 'New Year']);
    const [isAddingFestival, setIsAddingFestival] = React.useState(false);
    const [newFestivalName, setNewFestivalName] = React.useState('');
    const handleAddFestival = () => {
        if (newFestivalName.trim() && !availableFestivals.includes(newFestivalName.trim())) setAvailableFestivals(prev => [...prev, newFestivalName.trim()]);
        if (newFestivalName.trim() && !selectedFestivals.includes(newFestivalName.trim())) setSelectedFestivals(prev => [...prev, newFestivalName.trim()]);
        setNewFestivalName(''); setIsAddingFestival(false);
    };
    const [lastMinuteBooking, setLastMinuteBooking] = React.useState(true);
    const [lastMinuteDays, setLastMinuteDays] = React.useState('');
    const [lastMinuteIncreaseType, setLastMinuteIncreaseType] = React.useState('Fixed Price');
    const [lastMinuteValue, setLastMinuteValue] = React.useState('');
    
    const [cancellationFiles, setCancellationFiles] = React.useState<PolicyFile[]>([]);
    const [lastMinuteFiles, setLastMinuteFiles] = React.useState<PolicyFile[]>([]);
    const onLastMinuteUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        console.log("onLastMinuteUpload triggered, files selected:", e.target.files ? Array.from(e.target.files).map(f => f.name) : []);
        if (e.target.files) setLastMinuteFiles(prev => [...prev, ...Array.from(e.target.files!).map(f => ({ name: f.name, size: f.size, file: f }))]);
        if (lastMinuteInputRef.current) lastMinuteInputRef.current.value = '';
    };
    const removeLastMinuteFile = (idx: number) => setLastMinuteFiles(prev => prev.filter((_, i) => i !== idx));

    const [customDatesPricing, setCustomDatesPricing] = React.useState(false);
    const [customDatesIncreaseType, setCustomDatesIncreaseType] = React.useState('Percentage');
    const [customDatesValue, setCustomDatesValue] = React.useState('10');
    const [customDatesStartDate, setCustomDatesStartDate] = React.useState('');
    const [customDatesEndDate, setCustomDatesEndDate] = React.useState('');
    const [festivalPrices, setFestivalPrices] = React.useState<Record<string, { increaseType: string; value: string }>>({});

    const [policyFiles, setPolicyFiles] = React.useState<PolicyFile[]>([]);
    const policyInputRef = React.useRef<HTMLInputElement>(null);
    const onPolicyUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        console.log("onPolicyUpload triggered, files selected:", e.target.files ? Array.from(e.target.files).map(f => f.name) : []);
        if (e.target.files) setPolicyFiles(prev => [...prev, ...Array.from(e.target.files!).map(f => ({ name: f.name, size: f.size, file: f }))]);
        if (policyInputRef.current) policyInputRef.current.value = '';
    };

    // Integration States
    const [packageId, setPackageId] = React.useState<string | null>(null);
    const [packageGroupId, setPackageGroupId] = React.useState<string | null>(null);
    const [isSaving, setIsSaving] = React.useState(false);

    // Step 4 — file list in parent; upload UI matches AddonModal (step 2 add-on) with local ref inside Step4.
    const [sampleMediaFiles, setSampleMediaFiles] = React.useState<SampleMediaFile[]>([]);

    const mediaTypeFromSample = React.useCallback((smf: SampleMediaFile): 'image' | 'video' => {
        if (smf.mediaType) return smf.mediaType;
        if (smf.file?.type?.startsWith('video')) return 'video';
        const u = smf.preview.toLowerCase();
        if (/\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(u)) return 'video';
        return 'image';
    }, []);

    // Save current step to localStorage to preserve state on reload
    React.useEffect(() => {
        if (packageId) {
            localStorage.setItem(`caterer_active_step_${packageId}`, String(step));
        }
    }, [step, packageId]);

    const isInitializing = React.useRef(false);

    // Auto-save Step 3 inputs to localStorage in real-time to survive page reloads
    React.useEffect(() => {
        if (step === 3 && packageId) {
            const step3Draft = {
                teamEquipmentPrice,
                teamEquipmentUnit,
                guestTiers,
                weekendPricing,
                weekendIncreaseType,
                weekendValue,
                weekendDays,
                weekendSeason,
                seasonIncreaseType,
                seasonValue,
                festivalPricing,
                festivalIncreaseType,
                festivalValue,
                selectedFestivals,
                customDatesPricing,
                customDatesIncreaseType,
                customDatesValue,
                customDatesStartDate,
                customDatesEndDate,
                festivalPrices,
                lastMinuteBooking,
                lastMinuteDays,
                lastMinuteIncreaseType,
                lastMinuteValue,
                lastMinuteChargesDescription
            };
            localStorage.setItem(`caterer_step3_draft_${packageId}`, JSON.stringify(step3Draft));
        }
    }, [
        step, packageId, teamEquipmentPrice, teamEquipmentUnit, guestTiers,
        weekendPricing, weekendIncreaseType, weekendValue, weekendDays,
        weekendSeason, seasonIncreaseType, seasonValue,
        festivalPricing, festivalIncreaseType, festivalValue, selectedFestivals,
        customDatesPricing, customDatesIncreaseType, customDatesValue,
        customDatesStartDate, customDatesEndDate, festivalPrices,
        lastMinuteBooking, lastMinuteDays, lastMinuteIncreaseType, lastMinuteValue,
        lastMinuteChargesDescription
    ]);

    // Auto-initialize or restore draft package on mount
    React.useEffect(() => {
        if (isInitializing.current) return;
        isInitializing.current = true;

        const initOrRestorePackage = async () => {
            const vendorId = localStorage.getItem('vendor_id');
            if (!vendorId) {
                console.error("No vendor_id found in localStorage");
                setIsGlobalLoading(false);
                return;
            }
            try {
                // 1. Check if vendor already has a draft package in the database
                const draftRes = await fetch(apiUrl(`/packages/vendor/${vendorId}?status=Draft`));
                const draftData = await draftRes.json();
                
                if (draftData.status === 'SUCCESS' && draftData.packages && draftData.packages.length > 0 && localStorage.getItem('selected_package_id') !== 'new') {
                    const requestedPackageId = localStorage.getItem('selected_package_id');
                    const pkg = draftData.packages.find((item: any) => item._id === requestedPackageId) || draftData.packages[0];
                    setPackageId(pkg._id);
                    setPackageGroupId(pkg.packageGroupId);
                    sessionStorage.setItem('draft_package_id_Caterer', pkg._id);
                    
                    // Populate Step 1 (Event & Crew)
                    if (pkg.step1_eventAndCrew) {
                        const s1 = pkg.step1_eventAndCrew;
                        setPackageName(s1.packageName === 'Untitled Package' ? '' : s1.packageName || '');
                        if (s1.eventCategories) setEventCategories(s1.eventCategories.join(', '));
                        if (s1.duration) {
                            setMinDuration(String(s1.duration.minHours || ''));
                            setMaxDuration(String(s1.duration.maxHours || ''));
                        }
                        if (s1.durationOfSetup !== undefined) setSetupDuration(String(s1.durationOfSetup));
                        if (s1.crewSize) {
                            setMinCrewSize(String(s1.crewSize.minPeople || ''));
                            setMaxCrewSize(String(s1.crewSize.maxPeople || ''));
                        }
                        if (s1.capacity) {
                            setMinCapacity(String(s1.capacity.minGuests || ''));
                            setMaxCapacity(String(s1.capacity.maxGuests || ''));
                        }
                        setTastingSession(s1.tastingSession ? 'Yes' : 'No');
                        setTastingSessionCost(s1.tastingSessionCost ? s1.tastingSessionCost.toString() : '');
                        
                        const needs: string[] = [];
                        if (s1.venueNeeds?.power) needs.push('Power');
                        if (s1.venueNeeds?.ac) needs.push('AC');
                        if (s1.venueNeeds?.stage) needs.push('Stage');
                        if (s1.venueNeeds?.lighting) needs.push('Lighting');
                        if (s1.venueNeeds?.security) needs.push('Security');
                        if (s1.venueNeeds?.customText) {
                            const customs = s1.venueNeeds.customText.split(',').map((s: string) => s.trim()).filter(Boolean);
                            const options = ['Power', 'Camera', 'Stage', 'Lighting', 'Security', 'AC'];
                            needs.push(...customs.filter((c: string) => options.includes(c)));
                            const nonOptions = customs.filter((c: string) => !options.includes(c));
                            if (nonOptions.length > 0) {
                                setVenueRequest(nonOptions.join(', '));
                            }
                        }
                        setVenueNeeds(needs);
                    }
                    
                    // Populate Step 2 (Products & Pricing)
                    if (pkg.step2_productsAndPricing) {
                        const s2 = pkg.step2_productsAndPricing;
                        if (s2.crockery) {
                            setCrockeryIncluded(!!s2.crockery.included);
                            const cType = s2.crockery.type || [];
                            const cTypeArray = (Array.isArray(cType) ? cType : (typeof cType === 'string' ? [cType] : []))
                                .flatMap(s => typeof s === 'string' ? s.split(',').map(part => part.trim()) : [])
                                .filter(Boolean);
                            setCrockeryDisposable(cTypeArray.includes('Disposable'));
                            setCrockeryBoneChina(cTypeArray.includes('Bone china'));
                            const textParts = cTypeArray.filter((s: string) => s !== 'Disposable' && s !== 'Bone china' && s !== '');
                            setCrockeryType(textParts.join(', '));
                        }
                        if (s2.minMealsPreference !== undefined) setMinMealsPreference(s2.minMealsPreference);
                        if (s2.menus) {
                            setMenus(s2.menus.map((m: any, idx: number) => ({
                                id: m._id || Math.random().toString(36).substring(7),
                                name: m.name || `Menu ${idx + 1}`,
                                type: m.type || 'Breakfast',
                                serviceStyles: Array.isArray(m.serviceStyle) ? m.serviceStyle : [m.serviceStyle || 'Buffet'],
                                priceModel: String(m.perPlatePrice || m.priceModel || ''),
                                billingUnit: m.billingUnit || 'Per Plate',
                                isExpanded: false,
                                inventory: {
                                    'Salads': (m.items?.salads || []).map((x: any) => ({ name: x.name || '', foodType: x.foodType || 'Veg' })),
                                    'Breads': (m.items?.breads || []).map((x: any) => ({ name: x.name || '', foodType: x.foodType || 'Veg' })),
                                    'Rice': (m.items?.rice || []).map((x: any) => ({ name: x.name || '', foodType: x.foodType || 'Veg' })),
                                    'Starters': (m.items?.starters || []).map((x: any) => ({ name: x.name || '', foodType: x.foodType || 'Veg' })),
                                    'Main Course': (m.items?.mainCourse || []).map((x: any) => ({ name: x.name || '', foodType: x.foodType || 'Veg' })),
                                    'Dessert': (m.items?.dessert || []).map((x: any) => ({ name: x.name || '', foodType: x.foodType || 'Veg' })),
                                    'Beverages': (m.items?.beverages || []).map((x: any) => ({ name: x.name || '', foodType: x.foodType || 'Veg' })),
                                    'Desserts': (m.items?.desserts || []).map((x: any) => ({ name: x.name || '', foodType: x.foodType || 'Veg' })),
                                    'Chats': (m.items?.chats || []).map((x: any) => ({ name: x.name || '', foodType: x.foodType || 'Veg' })),
                                    'Miscellaneous': (m.items?.miscillenous || []).map((x: any) => ({ name: x.name || '', foodType: x.foodType || 'Veg' })),
                                    'Drinks': (m.items?.drinks || []).map((x: any) => ({ name: x.name || '', foodType: x.foodType || 'Veg' }))
                                }
                            })));
                        }
                        if (s2.addOns) {
                            setAddons(s2.addOns.map((a: any) => ({
                                id: a._id || Math.random().toString(36).substring(7),
                                type: a.addOnType || (a.type === 'Food' || a.type === 'Drinks' ? 'Product' : 'Service'),
                                name: a.name || '',
                                category: a.category || '',
                                subCategory: a.subCategory || '',
                                quantity: a.quantity || '',
                                isNonVeg: a.isNonVeg || false,
                                description: a.description || '',
                                price: String(a.price || ''),
                                billingUnit: a.billingUnit || 'Per hour',
                                policies: a.policyDocUrl ? a.policyDocUrl.split(',').map((u: string, i: number) => ({ name: `Policy Document ${i + 1}`, size: 0, preview: u })) : [],
                                media: (a.mediaUrls || []).map((url: string, i: number) => ({ name: `Media ${i+1}`, size: 0, preview: url })),
                                productType: a.type || 'Food'
                            })));
                        }
                        if (s2.included) setIncludedText(s2.included.join('\n'));
                        if (s2.notIncluded) setNotIncludedText(s2.notIncluded.join('\n'));
                    }

                    // Populate Step 3 (Policies & Charges)
                    if (pkg.step3_policiesAndCharges) {
                        const s3 = pkg.step3_policiesAndCharges;
                        if (s3.teamAndEquipment) {
                            setTeamEquipmentPrice(String(s3.teamAndEquipment.price || ''));
                            setTeamEquipmentUnit(s3.teamAndEquipment.billingUnit || 'Per hour');
                        }
                        if (s3.overtimeCharges) {
                            setOvertimePrice(String(s3.overtimeCharges.price || ''));
                        }
                        if (s3.lastMinuteChargesDescription) {
                            setLastMinuteChargesDescription(s3.lastMinuteChargesDescription);
                        }
                        if (s3.guestTiers && s3.guestTiers.length > 0) {
                            setGuestTiers(s3.guestTiers.map((gt: any) => ({
                                range: `Upto ${gt.maxGuests}`,
                                price: String(gt.price || '')
                            })));
                        }
                        if (s3.policiesDocUrl) {
                            const urls = s3.policiesDocUrl.split(',').map((s: string) => s.trim()).filter(Boolean);
                            setPolicyFiles(urls.map((url: string) => ({
                                name: url.substring(url.lastIndexOf('/') + 1) || 'policy.pdf',
                                size: 1024 * 1024,
                                preview: url
                            })));
                        }
                        if (s3.lastMinuteChargesDocUrl) {
                            const urls = s3.lastMinuteChargesDocUrl.split(',').map((s: string) => s.trim()).filter(Boolean);
                            setLastMinuteFiles(urls.map((url: string) => ({
                                name: url.substring(url.lastIndexOf('/') + 1) || 'charges.pdf',
                                size: 1024 * 1024,
                                preview: url
                            })));
                        }
                        if (s3.gstInclusive !== undefined) setGstInclusive(s3.gstInclusive);
                            if (s3.gstRatePercent !== undefined) setGstRatePercent(String(s3.gstRatePercent));
                            if (s3.dynamicPricing) {
                            const dp = s3.dynamicPricing;
                            setIsDynamicPricingEnabled(!!(dp.weekends?.enabled || dp.weddingSeason?.enabled || dp.festivals?.enabled || dp.customDates?.enabled));
                            const basePrice = s3.teamAndEquipment?.price || 0;
                            if (dp.weekends) {
                                setWeekendPricing(!!dp.weekends.enabled);
                                const isFixed = dp.weekends.price !== undefined && dp.weekends.price !== null && dp.weekends.price >= 0;
                                setWeekendIncreaseType((isFixed && dp.weekends.percentage === 0) ? 'Fixed Price' : 'Percentage');
                                setWeekendValue(String((isFixed && dp.weekends.percentage === 0) ? dp.weekends.price + basePrice : (dp.weekends.percentage || '')));
                            }
                            if (dp.weddingSeason) {
                                setWeekendSeason(!!dp.weddingSeason.enabled);
                                const isFixed = dp.weddingSeason.price !== undefined && dp.weddingSeason.price !== null && dp.weddingSeason.price >= 0;
                                setSeasonIncreaseType((isFixed && dp.weddingSeason.percentage === 0) ? 'Fixed Price' : 'Percentage');
                                setSeasonValue(String((isFixed && dp.weddingSeason.percentage === 0) ? dp.weddingSeason.price + basePrice : (dp.weddingSeason.percentage || '')));
                            }
                            if (dp.festivals) {
                                setFestivalPricing(!!dp.festivals.enabled);
                                if (dp.festivals.details) {
                                    const parsedDetails: Record<string, { increaseType: string; value: string }> = {};
                                    for (const [name, spec] of Object.entries(dp.festivals.details as any)) {
                                        const specTyped = spec as any;
                                        if (specTyped.increaseType === 'Fixed Price' || (specTyped.price !== undefined && specTyped.percentage === 0)) {
                                            parsedDetails[name] = { increaseType: 'Fixed Price', value: String((specTyped.price || 0) + basePrice) };
                                        } else {
                                            parsedDetails[name] = { increaseType: 'Percentage', value: String(specTyped.percentage || '') };
                                        }
                                    }
                                    setFestivalPrices(parsedDetails);
                                    setSelectedFestivals(Object.keys(dp.festivals.details));
                                }
                            }
                            if (dp.customDates) {
                                setCustomDatesPricing(!!dp.customDates.enabled);
                                const isFixed = dp.customDates.price !== undefined && dp.customDates.price !== null && dp.customDates.price >= 0;
                                setCustomDatesIncreaseType((isFixed && dp.customDates.percentage === 0) ? 'Fixed Price' : 'Percentage');
                                setCustomDatesValue(String((isFixed && dp.customDates.percentage === 0) ? dp.customDates.price + basePrice : (dp.customDates.percentage || '')));
                                setCustomDatesStartDate(dp.customDates.startDate || '');
                                setCustomDatesEndDate(dp.customDates.endDate || '');
                            }
                        }
                    }

                    // Populate Step 4 (Sample Media)
                    if (pkg.step4_sampleMedia && pkg.step4_sampleMedia.media) {
                        setSampleMediaFiles(pkg.step4_sampleMedia.media.map((m: any) => ({
                            name: m.fileName || m.name || 'file',
                            size: m.size || 0,
                            preview: m.url || '',
                            mediaType: m.type === 'video' ? 'video' : 'image',
                        })));
                    }

                    // Check if there is any local unsaved draft for Step 3 to recover
                    const localDraftStr = localStorage.getItem(`caterer_step3_draft_${pkg._id}`);
                    if (localDraftStr) {
                        try {
                            const ld = JSON.parse(localDraftStr);
                            if (ld.teamEquipmentPrice !== undefined) setTeamEquipmentPrice(ld.teamEquipmentPrice);
                            if (ld.teamEquipmentUnit !== undefined) setTeamEquipmentUnit(ld.teamEquipmentUnit);
                            if (ld.guestTiers !== undefined) setGuestTiers(ld.guestTiers);
                            if (ld.weekendPricing !== undefined) setWeekendPricing(ld.weekendPricing);
                            if (ld.weekendIncreaseType !== undefined) setWeekendIncreaseType(ld.weekendIncreaseType);
                            if (ld.weekendValue !== undefined) setWeekendValue(ld.weekendValue);
                            if (ld.weekendDays !== undefined) setWeekendDays(ld.weekendDays);
                            if (ld.weekendSeason !== undefined) setWeekendSeason(ld.weekendSeason);
                            if (ld.seasonIncreaseType !== undefined) setSeasonIncreaseType(ld.seasonIncreaseType);
                            if (ld.seasonValue !== undefined) setSeasonValue(ld.seasonValue);
                            if (ld.festivalPricing !== undefined) setFestivalPricing(ld.festivalPricing);
                            if (ld.festivalIncreaseType !== undefined) setFestivalIncreaseType(ld.festivalIncreaseType);
                            if (ld.festivalValue !== undefined) setFestivalValue(ld.festivalValue);
                            if (ld.selectedFestivals !== undefined) setSelectedFestivals(ld.selectedFestivals);
                            if (ld.customDatesPricing !== undefined) setCustomDatesPricing(ld.customDatesPricing);
                            if (ld.customDatesIncreaseType !== undefined) setCustomDatesIncreaseType(ld.customDatesIncreaseType);
                            if (ld.customDatesValue !== undefined) setCustomDatesValue(ld.customDatesValue);
                            if (ld.customDatesStartDate !== undefined) setCustomDatesStartDate(ld.customDatesStartDate);
                            if (ld.customDatesEndDate !== undefined) setCustomDatesEndDate(ld.customDatesEndDate);
                            if (ld.festivalPrices !== undefined) setFestivalPrices(ld.festivalPrices);
                            if (ld.lastMinuteBooking !== undefined) setLastMinuteBooking(ld.lastMinuteBooking);
                            if (ld.lastMinuteDays !== undefined) setLastMinuteDays(ld.lastMinuteDays);
                            if (ld.lastMinuteIncreaseType !== undefined) setLastMinuteIncreaseType(ld.lastMinuteIncreaseType);
                            if (ld.lastMinuteValue !== undefined) setLastMinuteValue(ld.lastMinuteValue);
                            if (ld.lastMinuteChargesDescription !== undefined) setLastMinuteChargesDescription(ld.lastMinuteChargesDescription);
                        } catch (e) {
                            console.error("Error restoring step 3 draft:", e);
                        }
                    }
                    
                    // Automatically route to next uncompleted step, prioritizing last viewed step
                    const savedStep = localStorage.getItem(`caterer_active_step_${pkg._id}`);
                    if (savedStep) {
                        setStep(parseInt(savedStep));
                    } else if (pkg.completedSteps && pkg.completedSteps.length > 0) {
                        const nextStep = Math.min(4, Math.max(...pkg.completedSteps) + 1);
                        setStep(nextStep);
                    }
                    return;
                }

                // 2. Fallback: Initialize a fresh draft if no draft package exists
                const res = await fetch(apiUrl('/packages/initialize'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        vendorId,
                        vendorType: 'Caterer',
                        bookingType: 'Ready-to-Book'
                    })
                });
                const data = await res.json();
                if (data.status === 'SUCCESS' && data.packageId) {
                    setPackageId(data.packageId);
                    setPackageGroupId(data.packageGroupId);
                    sessionStorage.setItem('draft_package_id_Caterer', data.packageId);
                        localStorage.setItem('selected_package_id', data.packageId);
                }
            } catch (err) {
                console.error("Error restoring/initializing package draft:", err);
            } finally {
                setIsGlobalLoading(false);
            }
        };
        initOrRestorePackage();
    }, []);

    const handleBack = () => { 
        if (step > 1) setStep(step - 1); 
        else if (onExitFlow) onExitFlow();
        else router.push('/dashboard/inventory'); 
    };

    const handleNext = async () => {
        let currentPackageId = packageId;
        if (!currentPackageId) {
            const vendorId = localStorage.getItem('vendor_id');
            if (!vendorId) {
                alert("Vendor ID not found in localStorage. Please log in first.");
                return;
            }
            setIsSaving(true);
            try {
                const initRes = await fetch(apiUrl('/packages/initialize'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        vendorId,
                        vendorType: 'Caterer',
                        bookingType: 'Ready-to-Book'
                    })
                });
                const initData = await initRes.json();
                if (initData.status === 'SUCCESS' && initData.packageId) {
                    currentPackageId = initData.packageId;
                    setPackageId(initData.packageId);
                    setPackageGroupId(initData.packageGroupId);
                    sessionStorage.setItem('draft_package_id_Caterer', initData.packageId);
                    localStorage.setItem('selected_package_id', initData.packageId);
                } else {
                    throw new Error(initData.message || "Could not initialize draft package on-the-fly.");
                }
            } catch (err: any) {
                alert("Failed to initialize draft package on-the-fly: " + err.message);
                setIsSaving(false);
                return;
            }
        }

        setIsSaving(true);
        try {
            if (step === 1) {
                if (!packageName || !eventCategories || !minDuration || !maxDuration || !setupDuration || !minCrewSize || !maxCrewSize || !minCapacity || !maxCapacity) {
                    alert("Please fill in all mandatory fields before continuing.");
                    setIsSaving(false);
                    return;
                }
                if (tastingSession === 'Yes' && !tastingSessionCost) {
                    alert("Please enter the cost for the tasting session.");
                    setIsSaving(false);
                    return;
                }
                if (venueNeeds.length === 0 && !venueRequest.trim()) {
                    alert("Please select at least one Venue Need or provide specific requests.");
                    setIsSaving(false);
                    return;
                }

                const pocName = localStorage.getItem('vendor_poc') || 'Point of Contact';
                const payload = {
                    packageName: packageName || `${variants.selectedVariant} Catering Package`,
                    eventCategories: eventCategories ? eventCategories.split(',').map(s => s.trim()) : ['Catering'],
                    poc: pocName,
                    duration: {
                        minHours: parseFloat(minDuration) || 0,
                        maxHours: parseFloat(maxDuration) || 0
                    },
                    durationOfSetup: parseFloat(setupDuration) || 0,
                    crewSize: {
                        minPeople: parseInt(minCrewSize) || 0,
                        maxPeople: parseInt(maxCrewSize) || 0,
                        roles: ["Caterer"]
                    },
                    capacity: {
                        minGuests: parseInt(minCapacity) || 0,
                        maxGuests: parseInt(maxCapacity) || 0
                    },
                    tastingSession: tastingSession === 'Yes',
                    tastingSessionCost: tastingSession === 'Yes' ? Number(tastingSessionCost) || 0 : 0,
                    venueNeeds: {
                        customText: venueRequest.trim()
                    },
                    venueNeedsList: venueNeeds
                };

                const res = await fetch(apiUrl(`/packages/${currentPackageId}/step/1`), {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                if (!res.ok) throw new Error("Failed to save Step 1 (Event & Crew).");
                setStep(2);
            } else if (step === 2) {
                if (menus.length === 0) {
                    alert("Please add at least one menu before proceeding.");
                    setIsSaving(false);
                    return;
                }
                if (addons.length === 0) {
                    alert("Please add at least one add-on before proceeding.");
                    setIsSaving(false);
                    return;
                }

                // Gather crockery details
                const selectedCrockeryTypes = [
                    ...(crockeryDisposable ? ['Disposable'] : []),
                    ...(crockeryBoneChina ? ['Bone china'] : []),
                    ...(crockeryType.trim() ? crockeryType.split(',').map(s => s.trim()).filter(Boolean) : [])
                ];

                // Upload addOn files
                const processedAddons = [];
                for (const a of addons) {
                    const uploadedPolicyUrls: string[] = [];
                    if (a.policies && a.policies.length > 0) {
                        for (const pf of a.policies) {
                            if (pf.file) {
                                const formData = new FormData();
                                formData.append('file', pf.file);
                                formData.append('uploadType', 'policies');
                                const uploadRes = await fetch('/api/upload', { headers: uploadAuthHeaders(), method: 'POST', body: formData });
                                if (uploadRes.ok) {
                                    const uploadData = await uploadRes.json();
                                    if (uploadData.url) uploadedPolicyUrls.push(uploadData.url);
                                }
                            } else if (pf.preview) {
                                uploadedPolicyUrls.push(pf.preview);
                            }
                        }
                    }
                    const policyDocUrl = uploadedPolicyUrls.join(',');

                    const mediaUrls: string[] = [];
                    if (a.media && a.media.length > 0) {
                        for (const m of a.media) {
                            if (m.file) {
                                const formData = new FormData();
                                formData.append('file', m.file);
                                const uploadRes = await fetch('/api/upload', { headers: uploadAuthHeaders(), method: 'POST', body: formData });
                                if (uploadRes.ok) {
                                    const uploadData = await uploadRes.json();
                                    if (uploadData.url) mediaUrls.push(uploadData.url);
                                }
                            } else if (m.preview) {
                                mediaUrls.push(m.preview);
                            }
                        }
                    }

                    processedAddons.push({
                        addOnType: a.type === 'Product' ? 'Product' : 'Service',
                        name: a.name,
                        type: a.productType === 'Food' || a.productType === 'Drinks' ? a.productType : 'Other',
                        category: a.category,
                        subCategory: a.subCategory,
                        quantity: a.quantity,
                        isNonVeg: a.isNonVeg,
                        description: a.description,
                        price: parseFloat(a.price) || 0,
                        billingUnit: a.billingUnit,
                        policyDocUrl,
                        mediaUrls
                    });
                }

                const payload = {
                    crockery: {
                        included: crockeryIncluded,
                        type: selectedCrockeryTypes.length > 0 ? selectedCrockeryTypes : ['Standard']
                    },
                    menus: menus.map(m => ({
                        name: m.name,
                        type: m.type,
                        serviceStyle: m.serviceStyles,
                        perPlatePrice: parseFloat(m.priceModel) || 0,
                        priceModel: m.priceModel || 'Per Plate',
                        billingUnit: m.billingUnit || 'Per Person',
                        items: {
                            salads: (m.inventory['Salads'] || []).map(x => ({ name: x.name, price: 0, foodType: x.foodType })),
                            breads: (m.inventory['Breads'] || []).map(x => ({ name: x.name, price: 0, foodType: x.foodType })),
                            rice: (m.inventory['Rice'] || []).map(x => ({ name: x.name, price: 0, foodType: x.foodType })),
                            starters: (m.inventory['Starters'] || []).map(x => ({ name: x.name, price: 0, foodType: x.foodType })),
                            mainCourse: (m.inventory['Main Course'] || []).map(x => ({ name: x.name, price: 0, foodType: x.foodType })),
                            dessert: (m.inventory['Dessert'] || []).map(x => ({ name: x.name, price: 0, foodType: x.foodType })),
                            beverages: (m.inventory['Beverages'] || []).map(x => ({ name: x.name, price: 0, foodType: x.foodType })),
                            desserts: (m.inventory['Desserts'] || []).map(x => ({ name: x.name, price: 0, foodType: x.foodType })),
                            chats: (m.inventory['Chats'] || []).map(x => ({ name: x.name, price: 0, foodType: x.foodType })),
                            miscillenous: (m.inventory['Miscellaneous'] || []).map(x => ({ name: x.name, price: 0, foodType: x.foodType })),
                            drinks: (m.inventory['Drinks'] || []).map(x => ({ name: x.name, price: 0, foodType: x.foodType }))
                        }
                    })),
                    addOns: processedAddons,
                    included: includedText.split('\n').filter(s => s.trim()),
                    notIncluded: notIncludedText.split('\n').filter(s => s.trim()),
                    minMealsPreference
                };

                const res = await fetch(apiUrl(`/packages/${packageId}/step/2`), {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                if (!res.ok) throw new Error("Failed to save Step 2 (Menus & Items).");
                setStep(3);
            } else if (step === 3) {
                // Upload policies to S3
                const policyUrls: string[] = [];
                for (const pf of policyFiles) {
                    if (pf.file) {
                        const formData = new FormData();
                        formData.append('file', pf.file);
                        const uploadRes = await fetch('/api/upload', { headers: uploadAuthHeaders(),
                            method: 'POST',
                            body: formData
                        });
                        if (uploadRes.ok) {
                            const uploadData = await uploadRes.json();
                            if (uploadData.url) policyUrls.push(uploadData.url);
                        }
                    } else if (pf.preview) {
                        // Keep already uploaded URL
                        policyUrls.push(pf.preview);
                    }
                }

                // Upload last minute charges files to S3
                const lastMinuteUrls: string[] = [];
                for (const lmf of lastMinuteFiles) {
                    if (lmf.file) {
                        const formData = new FormData();
                        formData.append('file', lmf.file);
                        const uploadRes = await fetch('/api/upload', { headers: uploadAuthHeaders(),
                            method: 'POST',
                            body: formData
                        });
                        if (uploadRes.ok) {
                            const uploadData = await uploadRes.json();
                            if (uploadData.url) lastMinuteUrls.push(uploadData.url);
                        }
                    } else if (lmf.preview) {
                        // Keep already uploaded URL
                        lastMinuteUrls.push(lmf.preview);
                    }
                }

                const payload = {
                    teamAndEquipment: {
                        price: parseFloat(teamEquipmentPrice) || 0,
                        billingUnit: teamEquipmentUnit
                    },
                    overtimeCharges: {
                        price: parseFloat(overtimePrice) || 0,
                        billingUnit: 'Per hour'
                    },
                    lastMinuteChargesDescription: lastMinuteChargesDescription,
                    guestTiers: guestTiers.map(tier => ({
                        maxGuests: parseInt(tier.range.replace(/\D/g, '')) || 0,
                        price: parseFloat(tier.price) || 0
                    })),
                    gstInclusive,
                    gstRatePercent: gstRatePercent ? parseFloat(gstRatePercent) : undefined,
                    dynamicPricing: {
                        weekends: {
                            enabled: weekendPricing,
                            price: weekendIncreaseType === 'Fixed Price' ? Math.max(0, (parseFloat(weekendValue) || 0) - (parseFloat(teamEquipmentPrice) || 20000)) : 0,
                            percentage: weekendIncreaseType === 'Percentage' ? (parseFloat(weekendValue) || 0) : 0
                        },
                        weddingSeason: {
                            enabled: weekendSeason,
                            price: seasonIncreaseType === 'Fixed Price' ? Math.max(0, (parseFloat(seasonValue) || 0) - (parseFloat(teamEquipmentPrice) || 20000)) : 0,
                            percentage: seasonIncreaseType === 'Percentage' ? (parseFloat(seasonValue) || 0) : 0
                        },
                        festivals: {
                            enabled: festivalPricing,
                            percentage: 0,
                            details: Object.fromEntries(
                                Object.entries(festivalPrices).map(([name, spec]) => [
                                    name,
                                    {
                                        increaseType: spec.increaseType,
                                        price: spec.increaseType === 'Fixed Price' ? Math.max(0, (parseFloat(spec.value) || 0) - (parseFloat(teamEquipmentPrice) || 20000)) : 0,
                                        percentage: spec.increaseType === 'Percentage' ? (parseFloat(spec.value) || 0) : 0
                                    }
                                ])
                            )
                        },
                        customDates: {
                            enabled: customDatesPricing,
                            price: customDatesIncreaseType === 'Fixed Price' ? Math.max(0, (parseFloat(customDatesValue) || 0) - (parseFloat(teamEquipmentPrice) || 20000)) : 0,
                            percentage: customDatesIncreaseType === 'Percentage' ? (parseFloat(customDatesValue) || 0) : 0,
                            startDate: customDatesStartDate,
                            endDate: customDatesEndDate
                        }
                    },
                    policiesDocUrl: policyUrls.join(', '),
                    lastMinuteChargesDocUrl: lastMinuteUrls.join(', ')
                };

                const res = await fetch(apiUrl(`/packages/${packageId}/step/3`), {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                if (!res.ok) throw new Error("Failed to save Step 3 (Policies & Pricing).");
                localStorage.removeItem(`caterer_step3_draft_${packageId}`);
                setStep(4);
            } else if (step === 4) {
                // Any rows still holding a local File (e.g. old sessions) upload now; otherwise reuse S3 URLs from state.
                const mediaPayload: { url: string; type: 'image' | 'video'; fileName: string; size: number }[] = [];
                for (const smf of sampleMediaFiles) {
                    if (smf.file) {
                        const formData = new FormData();
                        formData.append('file', smf.file);
                        const uploadRes = await fetch('/api/upload', { headers: uploadAuthHeaders(),
                            method: 'POST',
                            body: formData
                        });
                        if (uploadRes.ok) {
                            const uploadData = await uploadRes.json();
                            if (uploadData.url) {
                                mediaPayload.push({
                                    url: uploadData.url,
                                    type: smf.file.type.startsWith('video') ? 'video' : 'image',
                                    fileName: smf.name,
                                    size: smf.size
                                });
                            }
                        }
                    } else if (smf.preview) {
                        mediaPayload.push({
                            url: smf.preview,
                            type: mediaTypeFromSample(smf),
                            fileName: smf.name,
                            size: smf.size
                        });
                    }
                }

                const resStep4 = await fetch(apiUrl(`/packages/${packageId}/step/4`), {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ media: mediaPayload })
                });
                if (!resStep4.ok) throw new Error("Failed to save Step 4 (Media files).");

                sessionStorage.removeItem('draft_package_id_Caterer');
                if (onExitFlow) {
                    onExitFlow();
                } else {
                    router.push('/dashboard/packages/new');
                }
            }
        } catch (err: any) {
            console.error("Step navigation error:", err);
            alert(err.message || "Something went wrong saving this step. Please try again.");
        } finally {
            setIsSaving(false);
        }
    };

    const handleMagicFill = () => {
        setPackageName('Premium Royal Feast');
        setEventCategories('Wedding, Corporate, Anniversary');
        setMinDuration('4');
        setMaxDuration('12');
        setSetupDuration('2');
        setMinCrewSize('8');
        setMaxCrewSize('25');
        setMinCapacity('50');
        setMaxCapacity('500');
        setTastingSession('Yes');
        setTastingSessionCost('500');
        setVenueNeeds(['Power', 'Stage', 'Security', 'AC']);
        setVenueRequest('Requires clean water connection and minimum 4x4m kitchen space.');

        // Step 2
        setMenus([
            {
                id: 'menu_mock_1',
                name: 'Imperial Wedding Buffet',
                type: 'Lunch',
                serviceStyles: ['Buffet'],
                priceModel: '',
                billingUnit: 'Per Plate',
                isExpanded: true,
                inventory: {
                    Starters: [
                        { name: 'Paneer Tikka Shaslik', foodType: 'Veg' },
                        { name: 'Hara Bhara Kebab', foodType: 'Veg' },
                        { name: 'Crispy Corn Salt & Pepper', foodType: 'Veg' }
                    ],
                    'Main Course': [
                        { name: 'Dal Makhani Bukhara', foodType: 'Veg' },
                        { name: 'Kadhai Paneer', foodType: 'Veg' },
                        { name: 'Malai Kofta', foodType: 'Veg' },
                        { name: 'Butter Naan', foodType: 'Veg' },
                        { name: 'Jeera Pulao', foodType: 'Veg' }
                    ],
                    Dessert: [
                        { name: 'Hot Gulab Jamun', foodType: 'Veg' },
                        { name: 'Kesari Rasmalai', foodType: 'Veg' },
                        { name: 'Shahi Tukda', foodType: 'Veg' }
                    ],
                    Drinks: [
                        { name: 'Fresh Lime Mint Cooler', foodType: 'Veg' },
                        { name: 'Masala Butter Milk', foodType: 'Veg' },
                        { name: 'Mocktails', foodType: 'Veg' }
                    ]
                }
            }
        ]);
        setCrockeryIncluded(true);
        setCrockeryDisposable(false);
        setCrockeryBoneChina(true);
        setCrockeryType('Premium Bone China & Gold Rimmed Glassware');
        setAddons([
            {
                id: 'addon_mock_1',
                type: 'Product',
                name: 'Live Italian Pasta Station',
                category: 'Live Counter',
                subCategory: 'Italian',
                quantity: '1',
                description: 'Live pasta counter with chef, serving penne and fusilli with red/white sauce.',
                price: '7500',
                billingUnit: 'Per event',
                policies: [],
                media: [],
                productType: 'Food'
            }
        ]);

        // Step 3
        setTeamEquipmentPrice('2500');
        setTeamEquipmentUnit('Per hour');
        setGuestTiers([
            { range: 'Upto 50', price: '1800' },
            { range: 'Upto 100', price: '1600' },
            { range: 'Upto 200', price: '1400' },
            { range: 'Upto 500', price: '1200' }
        ]);
        setIsDynamicPricingEnabled(true);
        setWeekendPricing(true);
        setWeekendIncreaseType('Percentage');
        setWeekendValue('15');
        setWeekendDays(['Saturday', 'Sunday']);
        setWeekendSeason(true);
        setSeasonIncreaseType('Fixed Price');
        setSeasonValue('2200');
        setFestivalPricing(true);
        setFestivalIncreaseType('Percentage');
        setFestivalValue('20');
        setSelectedFestivals(['Diwali', 'New Year']);
        setLastMinuteBooking(true);
        setLastMinuteDays('4');
        setLastMinuteIncreaseType('Percentage');
        setLastMinuteValue('12');
        setCustomDatesPricing(true);
        setCustomDatesIncreaseType('Fixed Price');
        setCustomDatesValue('2600');
        setCustomDatesStartDate('2026-11-20');
        setCustomDatesEndDate('2026-11-25');
        setFestivalPrices({
            'Diwali': { increaseType: 'Percentage', value: '25' },
            'New Year': { increaseType: 'Fixed Price', value: '2400' }
        });
    };

    return (<>
        <button
            type="button"
            onClick={handleMagicFill}
            style={{
                position: 'fixed',
                top: '0px',
                right: '0px',
                width: '16px',
                height: '16px',
                zIndex: 999999,
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                outline: 'none',
            }}
            title="🪄 Test Magic Fill"
        />

        <FlowShell
            config={FLOW_CONFIG} step={step} onBack={handleBack} onNext={handleNext} isSaving={isSaving}
            isNextDisabled={step === 4 && sampleMediaFiles.length < 3}
            packageId={packageId}
            packageGroupId={packageGroupId}
            vendorType="Caterer"
            onVariantChange={(newId) => {
                localStorage.setItem('selected_package_id', newId);
                window.dispatchEvent(new Event('refresh_package_flow'));
            }}
        >
            {step === 1 && <CatererStep1EventAndCrew
                packageName={packageName} setPackageName={setPackageName}
                eventCategories={eventCategories} setEventCategories={setEventCategories}
                minDuration={minDuration} setMinDuration={setMinDuration}
                maxDuration={maxDuration} setMaxDuration={setMaxDuration}
                setupDuration={setupDuration} setSetupDuration={setSetupDuration}
                minCrewSize={minCrewSize} setMinCrewSize={setMinCrewSize}
                maxCrewSize={maxCrewSize} setMaxCrewSize={setMaxCrewSize}
                minCapacity={minCapacity} setMinCapacity={setMinCapacity}
                maxCapacity={maxCapacity} setMaxCapacity={setMaxCapacity}
                tastingSession={tastingSession} setTastingSession={setTastingSession}
                tastingSessionCost={tastingSessionCost} setTastingSessionCost={setTastingSessionCost}
                venueNeeds={venueNeeds} toggleVenueNeed={toggleVenueNeed}
                venueRequest={venueRequest} setVenueRequest={setVenueRequest}
                venueNeedsOptions={VENUE_NEEDS_OPTIONS}
            />}
            {step === 2 && packageId && packageGroupId && <CatererStep2ProductsAndPricing
                packageId={packageId}
                packageGroupId={packageGroupId}
                minMealsPreference={minMealsPreference}
                setMinMealsPreference={setMinMealsPreference}
                menus={menus} setMenus={setMenus} toggleMenuExpand={toggleMenuExpand} deleteMenu={deleteMenu} handleAddMenu={handleAddMenu}
                activeMenuDropdown={activeMenuDropdown} setActiveMenuDropdown={setActiveMenuDropdown}
                crockeryIncluded={crockeryIncluded} setCrockeryIncluded={setCrockeryIncluded}
                crockeryDisposable={crockeryDisposable} setCrockeryDisposable={setCrockeryDisposable}
                crockeryBoneChina={crockeryBoneChina} setCrockeryBoneChina={setCrockeryBoneChina}
                crockeryType={crockeryType} setCrockeryType={setCrockeryType}
                addons={addons} setAddons={setAddons}
                handleOpenAddonForm={handleOpenAddonForm}
                handleEditAddon={handleEditAddon}
                includedText={includedText} setIncludedText={setIncludedText}
                notIncludedText={notIncludedText} setNotIncludedText={setNotIncludedText}
            />}
            {step === 3 && <CatererStep3PoliciesAndCharges
                menus={menus} addons={addons}
                teamEquipmentPrice={teamEquipmentPrice} setTeamEquipmentPrice={setTeamEquipmentPrice}
                teamEquipmentUnit={teamEquipmentUnit} setTeamEquipmentUnit={setTeamEquipmentUnit}
                overtimePrice={overtimePrice} setOvertimePrice={setOvertimePrice}
                lastMinuteChargesDescription={lastMinuteChargesDescription} setLastMinuteChargesDescription={setLastMinuteChargesDescription}
                guestTiers={guestTiers} addGuestTierOption={addGuestTierOption} updateGuestTier={updateGuestTier} removeGuestTier={removeGuestTier}
                gstInclusive={gstInclusive}
                        setGstInclusive={setGstInclusive}
                        gstRatePercent={gstRatePercent}
                        setGstRatePercent={setGstRatePercent}
                        isDynamicPricingEnabled={isDynamicPricingEnabled} setIsDynamicPricingEnabled={setIsDynamicPricingEnabled}
                weekendPricing={weekendPricing} setWeekendPricing={setWeekendPricing}
                weekendIncreaseType={weekendIncreaseType} setWeekendIncreaseType={setWeekendIncreaseType}
                weekendValue={weekendValue} setWeekendValue={setWeekendValue}
                weekendDays={weekendDays} setWeekendDays={setWeekendDays}
                weekendSeason={weekendSeason} setWeekendSeason={setWeekendSeason}
                seasonIncreaseType={seasonIncreaseType} setSeasonIncreaseType={setSeasonIncreaseType}
                seasonValue={seasonValue} setSeasonValue={setSeasonValue}
                festivalPricing={festivalPricing} setFestivalPricing={setFestivalPricing}
                festivalIncreaseType={festivalIncreaseType} setFestivalIncreaseType={setFestivalIncreaseType}
                festivalValue={festivalValue} setFestivalValue={setFestivalValue}
                selectedFestivals={selectedFestivals} setSelectedFestivals={setSelectedFestivals}
                availableFestivals={availableFestivals}
                isAddingFestival={isAddingFestival} setIsAddingFestival={setIsAddingFestival}
                newFestivalName={newFestivalName} setNewFestivalName={setNewFestivalName}
                handleAddFestival={handleAddFestival}
                lastMinuteBooking={lastMinuteBooking} setLastMinuteBooking={setLastMinuteBooking}
                lastMinuteDays={lastMinuteDays} setLastMinuteDays={setLastMinuteDays}
                lastMinuteIncreaseType={lastMinuteIncreaseType} setLastMinuteIncreaseType={setLastMinuteIncreaseType}
                lastMinuteValue={lastMinuteValue} setLastMinuteValue={setLastMinuteValue}
                policyFiles={policyFiles} policyInputRef={policyInputRef} onPolicyUpload={onPolicyUpload}
                removePolicyFile={(i) => setPolicyFiles(prev => prev.filter((_, idx) => idx !== i))}
                cancellationFiles={cancellationFiles} setCancellationFiles={setCancellationFiles}
                lastMinuteInputRef={lastMinuteInputRef}
                lastMinuteFiles={lastMinuteFiles} setLastMinuteFiles={setLastMinuteFiles}
                setPolicyFiles={setPolicyFiles}
                onLastMinuteUpload={onLastMinuteUpload}
                removeLastMinuteFile={removeLastMinuteFile}
                customDatesPricing={customDatesPricing}
                setCustomDatesPricing={setCustomDatesPricing}
                customDatesIncreaseType={customDatesIncreaseType}
                setCustomDatesIncreaseType={setCustomDatesIncreaseType}
                customDatesValue={customDatesValue}
                setCustomDatesValue={setCustomDatesValue}
                customDatesStartDate={customDatesStartDate}
                setCustomDatesStartDate={setCustomDatesStartDate}
                customDatesEndDate={customDatesEndDate}
                setCustomDatesEndDate={setCustomDatesEndDate}
                festivalPrices={festivalPrices}
                setFestivalPrices={setFestivalPrices}
            />}
            {step === 4 && (
                <CatererStep4SampleAndMedia
                    sampleMediaFiles={sampleMediaFiles}
                    setSampleMediaFiles={setSampleMediaFiles}
                />
            )}
        </FlowShell>

        <AddonModal
            isOpen={isAddonModalOpen}
            onClose={() => setIsAddonModalOpen(false)}
            onSave={handleSaveAddon}
            vendorType="Caterer"
            addon={editingAddon}
        />
        </>
    );
}
