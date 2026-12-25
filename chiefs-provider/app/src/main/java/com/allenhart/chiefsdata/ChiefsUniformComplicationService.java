package com.allenhart.chiefsdata;

import android.os.RemoteException;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.wear.watchface.complications.data.ComplicationData;
import androidx.wear.watchface.complications.data.ComplicationType;
import androidx.wear.watchface.complications.data.PlainComplicationText;
import androidx.wear.watchface.complications.data.RangedValueComplicationData;
import androidx.wear.watchface.complications.datasource.ComplicationDataSourceService;
import androidx.wear.watchface.complications.datasource.ComplicationRequest;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class ChiefsUniformComplicationService extends ComplicationDataSourceService {

    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    @Override
    public void onComplicationRequest(
            @NonNull ComplicationRequest request,
            @NonNull ComplicationRequestListener listener) {
        if (request.getComplicationType() != ComplicationType.RANGED_VALUE) {
            try {
                listener.onComplicationData(null);
            } catch (RemoteException ignored) {
            }
            return;
        }

        executor.execute(() -> {
            ChiefsRepository.Status status = ChiefsRepository.fetchLatest(getApplicationContext(), false);
            int val = status.effectiveEncodedValue();
            String label = ChiefsRepository.labelForCode(val);
            ComplicationData data = new RangedValueComplicationData.Builder(
                    (float) val,
                    0f,
                    20f,
                    new PlainComplicationText.Builder("Chiefs Uniform: " + label).build()
            )
                    .setText(new PlainComplicationText.Builder(label).build())
                    .build();
            try {
                listener.onComplicationData(data);
            } catch (RemoteException ignored) {
            }
        });
    }

    @Nullable
    @Override
    public ComplicationData getPreviewData(@NonNull ComplicationType type) {
        if (type != ComplicationType.RANGED_VALUE) {
            return null;
        }
        return new RangedValueComplicationData.Builder(
                11f,
                0f,
                20f,
                new PlainComplicationText.Builder("Chiefs Red on White").build()
        )
                .setText(new PlainComplicationText.Builder("Red on White").build())
                .build();
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        executor.shutdownNow();
    }
}
